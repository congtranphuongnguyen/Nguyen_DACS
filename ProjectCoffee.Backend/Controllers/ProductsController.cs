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
    public class ProductsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly UserLoyaltyService _loyaltyService;

        public ProductsController(ApplicationDbContext context, UserLoyaltyService loyaltyService)
        {
            _context = context;
            _loyaltyService = loyaltyService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<Product>>> GetProducts(
            [FromQuery] string? category,
            [FromQuery] bool includeHidden = false)
        {
            try
            {
                var query = _context.Products.Include(p => p.Category).AsNoTracking().AsQueryable();

                var canSeeHidden = includeHidden && User.IsAdmin();
                if (!canSeeHidden)
                {
                    query = query.Where(p => p.IsHidden != true && p.IsSecret != true);
                }

                if (!string.IsNullOrWhiteSpace(category))
                {
                    var normalizedCategory = category.Trim().ToLowerInvariant();
                    query = query.Where(p => p.Category != null && p.Category.CategoryName.Trim().ToLower() == normalizedCategory);
                }

                var products = await query.ToListAsync();
                return Ok(products);
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "Không thể tải danh sách sản phẩm. Vui lòng thử lại sau." });
            }
        }

        [HttpGet("secret")]
        [Authorize]
        public async Task<ActionResult<IEnumerable<Product>>> GetSecretProducts()
        {
            var userId = User.GetUserId();
            if (userId == null)
            {
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null)
            {
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            if (await _loyaltyService.SyncUserLoyaltyAsync(user))
            {
                await _context.SaveChangesAsync();
            }

            if (!user.IsCoffeeLover &&
                user.TotalOrders < UserLoyaltyService.SecretMenuUnlockThreshold &&
                !string.Equals(user.Role, "admin", StringComparison.OrdinalIgnoreCase))
            {
                return Forbid();
            }

            try
            {
                var products = await _context.Products
                    .Include(p => p.Category)
                    .AsNoTracking()
                    .Where(p => p.IsSecret == true && p.IsHidden != true)
                    .ToListAsync();
                return Ok(products);
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "Không thể tải danh sách sản phẩm đặc biệt. Vui lòng thử lại sau." });
            }
        }

        [HttpGet("{id:int}")]
        [AllowAnonymous]
        public async Task<ActionResult<Product>> GetProduct(int id)
        {
            var product = await _context.Products
                .Include(p => p.Category)
                .AsNoTracking()
                .FirstOrDefaultAsync(p => p.ProductId == id);

            if (product == null)
            {
                return NotFound(new { message = "Không tìm thấy sản phẩm." });
            }

            if ((product.IsHidden == true || product.IsSecret == true) && !User.IsAdmin())
            {
                return NotFound(new { message = "Không tìm thấy sản phẩm." });
            }

            return Ok(product);
        }

        [HttpGet("roast-date/{id:int}")]
        [AllowAnonymous]
        public async Task<ActionResult<object>> GetRoastDate(int id)
        {
            var product = await _context.Products
                .AsNoTracking()
                .Where(p => p.ProductId == id && p.IsHidden != true)
                .Select(p => new { p.ProductId, p.ProductName, p.RoastDate })
                .FirstOrDefaultAsync();

            if (product == null)
            {
                return NotFound(new { message = "Không tìm thấy sản phẩm." });
            }

            return Ok(product);
        }

        [HttpPost]
        [Authorize(Roles = "admin")]
        public async Task<ActionResult<Product>> CreateProduct([FromBody] ProductUpsertRequest request)
        {
            var categoryId = await ResolveCategoryIdAsync(request.CategoryName ?? request.Category);

            var product = new Product
            {
                ProductName = request.ProductName.Trim(),
                Price = request.Price,
                ImageURL = request.ImageURL?.Trim(),
                Description = request.Description?.Trim(),
                CategoryId = categoryId,
                RoastDate = request.RoastDate,
                StockQuantity = request.StockQuantity,
                IsSingleOrigin = request.IsSingleOrigin,
                IsHidden = request.IsHidden ?? false,
                IsSecret = request.IsSecret ?? false,
                IsSoldOut = request.IsSoldOut ?? false,
                RoastLevel = request.RoastLevel?.Trim(),
                Region = request.Region?.Trim(),
                Label = request.Label?.Trim()
            };

            _context.Products.Add(product);
            await _context.SaveChangesAsync();

            var created = await _context.Products
                .Include(p => p.Category)
                .AsNoTracking()
                .FirstAsync(p => p.ProductId == product.ProductId);

            return CreatedAtAction(nameof(GetProduct), new { id = created.ProductId }, created);
        }

        [HttpPut("{id:int}")]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> UpdateProduct(int id, [FromBody] ProductUpsertRequest request)
        {
            var existingProduct = await _context.Products
                .Include(p => p.Category)
                .FirstOrDefaultAsync(p => p.ProductId == id);

            if (existingProduct == null)
            {
                return NotFound(new { message = "Không tìm thấy sản phẩm." });
            }

            existingProduct.ProductName = request.ProductName.Trim();
            existingProduct.Price = request.Price;
            existingProduct.ImageURL = request.ImageURL?.Trim();
            existingProduct.Description = request.Description?.Trim();
            existingProduct.IsHidden = request.IsHidden ?? existingProduct.IsHidden;
            existingProduct.IsSecret = request.IsSecret ?? existingProduct.IsSecret;
            existingProduct.IsSoldOut = request.IsSoldOut ?? existingProduct.IsSoldOut;
            existingProduct.RoastDate = request.RoastDate ?? existingProduct.RoastDate;
            existingProduct.StockQuantity = request.StockQuantity ?? existingProduct.StockQuantity;
            existingProduct.IsSingleOrigin = request.IsSingleOrigin ?? existingProduct.IsSingleOrigin;
            existingProduct.RoastLevel = request.RoastLevel?.Trim() ?? existingProduct.RoastLevel;
            existingProduct.Region = request.Region?.Trim() ?? existingProduct.Region;
            existingProduct.Label = request.Label?.Trim() ?? existingProduct.Label;
            existingProduct.CategoryId = await ResolveCategoryIdAsync(request.CategoryName ?? request.Category);

            await _context.SaveChangesAsync();

            var updated = await _context.Products
                .Include(p => p.Category)
                .AsNoTracking()
                .FirstAsync(p => p.ProductId == id);

            return Ok(new { success = true, message = "Cập nhật thành công", product = updated });
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> DeleteProduct(int id)
        {
            var product = await _context.Products.FirstOrDefaultAsync(p => p.ProductId == id);
            if (product == null)
            {
                return NotFound(new { message = "Không tìm thấy sản phẩm." });
            }

            var hasJournals = await _context.FlavorJournal.AnyAsync(j => j.ProductId == id);
            if (hasJournals)
            {
                return Conflict(new { message = "Sản phẩm đã có dữ liệu nhật ký hương vị, vui lòng chuyển sang trạng thái Ẩn thay vì xóa." });
            }

            try
            {
                _context.Products.Remove(product);
                await _context.SaveChangesAsync();
                return Ok(new { success = true, message = "Đã xóa sản phẩm." });
            }
            catch (DbUpdateException)
            {
                return Conflict(new { message = "Sản phẩm đang được tham chiếu trong đơn hàng, vui lòng chuyển sang trạng thái Ẩn thay vì xóa." });
            }
        }

        private async Task<int?> ResolveCategoryIdAsync(string? categoryName)
        {
            if (string.IsNullOrWhiteSpace(categoryName))
            {
                return null;
            }

            var trimmed = categoryName.Trim();
            var normalized = trimmed.ToLowerInvariant();
            var categoryEntity = await _context.Categories
                .FirstOrDefaultAsync(c => c.CategoryName.ToLower() == normalized);

            if (categoryEntity == null)
            {
                categoryEntity = new Category { CategoryName = trimmed };
                _context.Categories.Add(categoryEntity);
                await _context.SaveChangesAsync();
            }

            return categoryEntity.CategoryId;
        }
    }
}
