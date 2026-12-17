using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProjectCoffee.Backend.Data;
using ProjectCoffee.Backend.DTOs;
using ProjectCoffee.Backend.Models;
using ProjectCoffee.Backend.Services;

namespace ProjectCoffee.Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class OrdersController : ControllerBase
    {
        private static readonly Dictionary<string, HashSet<string>> AllowedTransitions = new(StringComparer.OrdinalIgnoreCase)
        {
            ["pending"] = new(StringComparer.OrdinalIgnoreCase) { "processing", "cancelled" },
            ["processing"] = new(StringComparer.OrdinalIgnoreCase) { "ready", "cancelled" },
            ["ready"] = new(StringComparer.OrdinalIgnoreCase) { "completed", "cancelled" },
            ["completed"] = new(StringComparer.OrdinalIgnoreCase),
            ["cancelled"] = new(StringComparer.OrdinalIgnoreCase)
        };

        private static readonly HashSet<string> AllowedPaymentMethods = new(StringComparer.OrdinalIgnoreCase)
        {
            "card", "wallet", "cod", "qr_sepay", "qr_transfer"
        };

        private static readonly Dictionary<string, decimal> SizeSurcharges = new(StringComparer.OrdinalIgnoreCase)
        {
            ["s"] = 0m,
            ["m"] = 0m,
            ["l"] = 10000m,
            ["small"] = 0m,
            ["medium"] = 0m,
            ["large"] = 10000m
        };

        private static readonly Dictionary<string, decimal> PromoDiscounts = new(StringComparer.OrdinalIgnoreCase)
        {
            ["RITUAL10"] = 0.10m,
            ["COFFEE5"] = 0.05m
        };

        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly UserLoyaltyService _loyaltyService;

        public OrdersController(
            ApplicationDbContext context,
            IConfiguration configuration,
            UserLoyaltyService loyaltyService)
        {
            _context = context;
            _configuration = configuration;
            _loyaltyService = loyaltyService;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Order>>> GetOrders([FromQuery] string? email)
        {
            var currentUserId = User.GetUserId();
            var currentUserEmail = User.GetUserEmail();
            if (currentUserId == null || string.IsNullOrEmpty(currentUserEmail))
            {
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            if (User.IsAdmin())
            {
                var adminQuery = _context.Orders.AsNoTracking().AsQueryable();
                if (!string.IsNullOrWhiteSpace(email))
                {
                    var normalizedFilter = email.Trim().ToLowerInvariant();
                    adminQuery = adminQuery.Where(o => o.UserEmail != null && o.UserEmail.ToLower() == normalizedFilter);
                }

                return Ok(await adminQuery.OrderByDescending(o => o.CreatedAt).ToListAsync());
            }

            // Regular users can only see their own orders regardless of any query parameter
            var userOrders = await _context.Orders
                .AsNoTracking()
                .Where(o => (o.UserId != null && o.UserId == currentUserId) || (o.UserEmail != null && o.UserEmail.ToLower() == currentUserEmail))
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync();

            return Ok(userOrders);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<Order>> GetOrderById(int id)
        {
            var currentUserId = User.GetUserId();
            var currentUserEmail = User.GetUserEmail();
            if (currentUserId == null || string.IsNullOrEmpty(currentUserEmail))
            {
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            var order = await _context.Orders.AsNoTracking().FirstOrDefaultAsync(o => o.Id == id);
            if (order == null)
            {
                return NotFound(new { message = "Không tìm thấy đơn hàng." });
            }

            var isOwner = (order.UserId != null && order.UserId == currentUserId) ||
                          string.Equals(order.UserEmail, currentUserEmail, StringComparison.OrdinalIgnoreCase);

            if (!isOwner && !User.IsAdmin())
            {
                return Forbid();
            }

            return Ok(order);
        }

        [HttpPost]
        public async Task<ActionResult<CreateOrderResponse>> PostOrder([FromBody] CreateOrderRequest request)
        {
            var currentUserId = User.GetUserId();
            var currentUserEmail = User.GetUserEmail();
            if (currentUserId == null || string.IsNullOrEmpty(currentUserEmail))
            {
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            var paymentMethod = request.PaymentMethod.Trim().ToLowerInvariant();
            if (!AllowedPaymentMethods.Contains(paymentMethod))
            {
                return BadRequest(new { message = "Phương thức thanh toán không hợp lệ." });
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == currentUserId.Value);
            if (user == null)
            {
                return Unauthorized(new { message = "Tài khoản không tồn tại." });
            }

            await _loyaltyService.SyncUserLoyaltyAsync(user);

            var productIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
            var products = await _context.Products
                .Where(p => productIds.Contains(p.ProductId))
                .ToDictionaryAsync(p => p.ProductId);

            var toppingsMap = (await _context.Toppings.AsNoTracking().ToListAsync())
                .ToDictionary(t => t.ToppingName.Trim().ToLowerInvariant(), t => t);

            decimal subtotal = 0m;
            var itemSummaries = new List<string>();
            var allToppingNames = new List<string>();
            var orderDetails = new List<OrderDetail>();

            foreach (var itemReq in request.Items)
            {
                if (!products.TryGetValue(itemReq.ProductId, out var product) || product.IsHidden == true)
                {
                    return BadRequest(new { message = $"Sản phẩm (ID: {itemReq.ProductId}) không tồn tại hoặc không khả dụng." });
                }

                if (product.IsSoldOut == true)
                {
                    return BadRequest(new { message = $"Sản phẩm '{product.ProductName}' hiện đã hết hàng." });
                }

                if (product.IsSecret == true &&
                    !user.IsCoffeeLover &&
                    !string.Equals(user.Role, "admin", StringComparison.OrdinalIgnoreCase))
                {
                    return Forbid();
                }

                if (product.StockQuantity.HasValue)
                {
                    if (product.StockQuantity.Value < itemReq.Quantity)
                    {
                        return BadRequest(new { message = $"Sản phẩm '{product.ProductName}' không đủ tồn kho (còn {product.StockQuantity.Value})." });
                    }

                    product.StockQuantity -= itemReq.Quantity;
                    if (product.StockQuantity.Value == 0)
                    {
                        product.IsSoldOut = true;
                    }
                }

                decimal sizeSurcharge = 0m;
                string? normalizedSize = null;
                if (!string.IsNullOrWhiteSpace(itemReq.Size))
                {
                    normalizedSize = itemReq.Size.Trim();
                    if (!SizeSurcharges.TryGetValue(normalizedSize, out sizeSurcharge))
                    {
                        return BadRequest(new { message = $"Kích thước '{normalizedSize}' không hợp lệ." });
                    }
                }

                decimal toppingSurcharge = 0m;
                var validatedToppings = new List<string>();
                if (itemReq.Toppings != null && itemReq.Toppings.Count > 0)
                {
                    foreach (var rawTopping in itemReq.Toppings.Distinct(StringComparer.OrdinalIgnoreCase))
                    {
                        var trimmedTopping = rawTopping.Trim();
                        if (string.IsNullOrEmpty(trimmedTopping)) continue;

                        if (!toppingsMap.TryGetValue(trimmedTopping.ToLowerInvariant(), out var toppingEntity))
                        {
                            return BadRequest(new { message = $"Topping '{trimmedTopping}' không hợp lệ." });
                        }

                        toppingSurcharge += toppingEntity.Price;
                        validatedToppings.Add(toppingEntity.ToppingName);
                        allToppingNames.Add(toppingEntity.ToppingName);
                    }
                }

                var serverUnitPrice = product.Price + sizeSurcharge + toppingSurcharge;
                subtotal += serverUnitPrice * itemReq.Quantity;

                orderDetails.Add(new OrderDetail
                {
                    ProductId = product.ProductId,
                    Quantity = itemReq.Quantity,
                    UnitPrice = serverUnitPrice
                });

                var customParts = new List<string> { itemReq.Quantity.ToString() };
                if (!string.IsNullOrEmpty(normalizedSize)) customParts.Add($"Size: {normalizedSize}");
                if (!string.IsNullOrWhiteSpace(itemReq.Sugar)) customParts.Add($"Đường: {itemReq.Sugar.Trim()}");
                if (!string.IsNullOrWhiteSpace(itemReq.Ice)) customParts.Add($"Đá: {itemReq.Ice.Trim()}");
                var toppingSuffix = validatedToppings.Count > 0 ? $" + {string.Join(", ", validatedToppings)}" : string.Empty;
                itemSummaries.Add($"{product.ProductName} ({string.Join(" | ", customParts)}{toppingSuffix})");
            }

            decimal discountAmount = 0m;
            if (request.UseCoffeeLoverPerk)
            {
                if (!user.IsCoffeeLover)
                {
                    return BadRequest(new { message = "Tài khoản chưa mở khóa đặc quyền Coffee Lover." });
                }

                discountAmount = Math.Round(subtotal * 0.10m, 0, MidpointRounding.AwayFromZero);
                itemSummaries.Add("Bánh quy bơ (Quà tặng) (1)");
            }
            else if (!string.IsNullOrWhiteSpace(request.PromoCode))
            {
                var promo = request.PromoCode.Trim();
                if (!PromoDiscounts.TryGetValue(promo, out var discountRate))
                {
                    return BadRequest(new { message = "Mã khuyến mãi không hợp lệ." });
                }

                discountAmount = Math.Round(subtotal * discountRate, 0, MidpointRounding.AwayFromZero);
            }

            var shippingFee = subtotal > 0 ? 30000m : 0m;
            var afterDiscount = Math.Max(0m, subtotal - discountAmount);
            var taxAmount = Math.Round(afterDiscount * 0.08m, 0, MidpointRounding.AwayFromZero);
            var finalTotal = afterDiscount + shippingFee + taxAmount;

            var shipping = request.Shipping;
            var shippingAddress = $"{shipping.FirstName.Trim()} {shipping.LastName.Trim()}, {shipping.Address.Trim()}, {shipping.City.Trim()}, {shipping.State.Trim()} {shipping.ZipCode.Trim()}";

            var order = new Order
            {
                OrderNumber = $"ORD-{Random.Shared.Next(100000, 999999)}",
                UserId = user.Id,
                UserEmail = user.Email,
                Items = string.Join(", ", itemSummaries),
                Topping = allToppingNames.Count > 0 ? string.Join(", ", allToppingNames.Distinct()) : null,
                Subtotal = subtotal,
                DiscountAmount = discountAmount,
                ShippingFee = shippingFee,
                TaxAmount = taxAmount,
                Total = finalTotal,
                ShippingAddress = shippingAddress,
                PaymentMethod = paymentMethod,
                Status = "pending",
                CreatedAt = DateTime.UtcNow
            };

            _context.Orders.Add(order);
            await _context.SaveChangesAsync();

            foreach (var detail in orderDetails)
            {
                detail.OrderId = order.Id;
                _context.OrderDetails.Add(detail);
            }

            await _context.SaveChangesAsync();
            await _loyaltyService.SyncUserLoyaltyAsync(user);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            QrPaymentInfoResponse? qrPayment = null;
            if (paymentMethod is "qr_sepay" or "qr_transfer")
            {
                var bank = _configuration["SePayQr:Bank"]?.Trim();
                var accountNumber = _configuration["SePayQr:AccountNumber"]?.Trim();
                var accountName = _configuration["SePayQr:AccountName"]?.Trim() ?? string.Empty;
                var template = _configuration["SePayQr:Template"]?.Trim();
                if (string.IsNullOrWhiteSpace(template)) template = "compact";
                var prefix = _configuration["SePayQr:Prefix"]?.Trim();

                if (string.IsNullOrWhiteSpace(bank) || string.IsNullOrWhiteSpace(accountNumber))
                {
                    return StatusCode(StatusCodes.Status500InternalServerError, new
                    {
                        message = "Thông tin tài khoản SePay QR chưa được cấu hình."
                    });
                }

                var qrAmount = (long)Math.Round(order.Total, 0, MidpointRounding.AwayFromZero);
                var orderRef = order.OrderNumber ?? $"ORD-{order.Id}";
                var transferContent = string.IsNullOrWhiteSpace(prefix) ? orderRef : $"{prefix} {orderRef}";
                var qrImageUrl =
                    $"https://vietqr.app/img?bank={Uri.EscapeDataString(bank)}" +
                    $"&acc={Uri.EscapeDataString(accountNumber)}" +
                    $"&template={Uri.EscapeDataString(template)}" +
                    $"&amount={qrAmount}" +
                    $"&des={Uri.EscapeDataString(transferContent)}" +
                    $"&showinfo=true" +
                    $"&holder={Uri.EscapeDataString(accountName)}";

                qrPayment = new QrPaymentInfoResponse
                {
                    Bank = bank,
                    AccountNumber = accountNumber,
                    AccountName = accountName,
                    Amount = qrAmount,
                    TransferContent = transferContent,
                    QrImageUrl = qrImageUrl
                };
            }

            var response = new CreateOrderResponse
            {
                Id = order.Id,
                UserId = order.UserId,
                OrderNumber = order.OrderNumber,
                UserEmail = order.UserEmail,
                Items = order.Items,
                Total = order.Total,
                Subtotal = order.Subtotal,
                DiscountAmount = order.DiscountAmount,
                ShippingFee = order.ShippingFee,
                TaxAmount = order.TaxAmount,
                ShippingAddress = order.ShippingAddress,
                PaymentMethod = order.PaymentMethod,
                Topping = order.Topping,
                CreatedAt = order.CreatedAt,
                Status = order.Status,
                QrPayment = qrPayment
            };

            return CreatedAtAction(nameof(GetOrderById), new { id = order.Id }, response);
        }

        // PUT: api/Orders/5/status
        [HttpPut("{id:int}/status")]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> UpdateOrderStatus(int id, [FromBody] UpdateOrderStatusRequest request)
        {
            var targetStatus = request.Status.Trim().ToLowerInvariant();
            if (!AllowedTransitions.ContainsKey(targetStatus))
            {
                return BadRequest(new { message = "Trạng thái đơn hàng không hợp lệ." });
            }

            return await TransitionOrderStatusAsync(id, targetStatus);
        }

        // PUT: api/Orders/5/complete
        [HttpPut("{id:int}/complete")]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> CompleteOrder(int id)
        {
            return await TransitionOrderStatusAsync(id, "completed");
        }

        private async Task<IActionResult> TransitionOrderStatusAsync(int orderId, string targetStatus)
        {
            await using var transaction = await _context.Database.BeginTransactionAsync();

            var order = await _context.Orders.FirstOrDefaultAsync(o => o.Id == orderId);
            if (order == null)
            {
                return NotFound(new { message = "Không tìm thấy đơn hàng." });
            }

            var currentStatus = string.IsNullOrWhiteSpace(order.Status)
                ? "pending"
                : order.Status.Trim().ToLowerInvariant();

            if (currentStatus == targetStatus)
            {
                await transaction.CommitAsync();
                return Ok(order);
            }

            if (!AllowedTransitions.TryGetValue(currentStatus, out var allowedTargets) ||
                !allowedTargets.Contains(targetStatus))
            {
                return BadRequest(new
                {
                    message = $"Không thể chuyển trạng thái đơn từ '{currentStatus}' sang '{targetStatus}'."
                });
            }

            order.Status = targetStatus;
            await _context.SaveChangesAsync();

            if (targetStatus == "completed" || targetStatus == "cancelled")
            {
                var normalizedOrderEmail = (order.UserEmail ?? string.Empty).Trim().ToLowerInvariant();
                var user = await _context.Users.FirstOrDefaultAsync(u =>
                    (order.UserId != null && u.Id == order.UserId) ||
                    (!string.IsNullOrEmpty(normalizedOrderEmail) && u.Email.ToLower() == normalizedOrderEmail));

                if (user != null)
                {
                    if (targetStatus == "completed")
                    {
                        var orderUnits = await _context.OrderDetails
                            .Where(d => d.OrderId == orderId)
                            .SumAsync(d => (int?)d.Quantity) ?? 0;
                        var awardedUnits = orderUnits > 0 ? orderUnits : 1;

                        user.Points += awardedUnits * 10;
                    }

                    await _loyaltyService.SyncUserLoyaltyAsync(
                        user,
                        allowRevoke: targetStatus == "cancelled");
                    await _context.SaveChangesAsync();
                }
            }

            await transaction.CommitAsync();

            return Ok(order);
        }
    }
}
