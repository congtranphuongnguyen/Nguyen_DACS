using System.ComponentModel.DataAnnotations;

namespace ProjectCoffee.Backend.DTOs
{
    public class CreateOrderRequest
    {
        [Required(ErrorMessage = "Đơn hàng phải có ít nhất 1 sản phẩm.")]
        [MinLength(1, ErrorMessage = "Đơn hàng phải có ít nhất 1 sản phẩm.")]
        [MaxLength(50, ErrorMessage = "Không thể đặt quá 50 dòng sản phẩm trong một đơn.")]
        public List<OrderItemRequest> Items { get; set; } = new();

        [Required(ErrorMessage = "Thông tin giao hàng là bắt buộc.")]
        public ShippingInfoRequest Shipping { get; set; } = new();

        [Required(ErrorMessage = "Phương thức thanh toán là bắt buộc.")]
        [MaxLength(30)]
        public string PaymentMethod { get; set; } = "card";

        public bool UseCoffeeLoverPerk { get; set; } = false;

        [MaxLength(50)]
        public string? PromoCode { get; set; }
    }

    public class OrderItemRequest
    {
        [Range(1, int.MaxValue, ErrorMessage = "ProductId không hợp lệ.")]
        public int ProductId { get; set; }

        [Range(1, 50, ErrorMessage = "Số lượng mỗi sản phẩm phải từ 1 đến 50.")]
        public int Quantity { get; set; }

        [MaxLength(20)]
        public string? Size { get; set; }

        [MaxLength(30)]
        public string? Sugar { get; set; }

        [MaxLength(40)]
        public string? Ice { get; set; }

        [MaxLength(10, ErrorMessage = "Tối đa 10 topping cho mỗi món.")]
        public List<string>? Toppings { get; set; }
    }

    public class ShippingInfoRequest
    {
        [Required(ErrorMessage = "Tên là bắt buộc.")]
        [MaxLength(100)]
        public string FirstName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Họ là bắt buộc.")]
        [MaxLength(100)]
        public string LastName { get; set; } = string.Empty;

        [Required(ErrorMessage = "Địa chỉ giao hàng là bắt buộc.")]
        [MaxLength(250)]
        public string Address { get; set; } = string.Empty;

        [Required(ErrorMessage = "Thành phố là bắt buộc.")]
        [MaxLength(100)]
        public string City { get; set; } = string.Empty;

        [Required(ErrorMessage = "Tỉnh/Bang là bắt buộc.")]
        [MaxLength(100)]
        public string State { get; set; } = string.Empty;

        [Required(ErrorMessage = "Mã bưu điện là bắt buộc.")]
        [MaxLength(30)]
        public string ZipCode { get; set; } = string.Empty;
    }

    public class UpdateOrderStatusRequest
    {
        [Required(ErrorMessage = "Trạng thái mới là bắt buộc.")]
        [MaxLength(30)]
        public string Status { get; set; } = string.Empty;
    }

    public class QrPaymentInfoResponse
    {
        public string Bank { get; set; } = string.Empty;
        public string AccountNumber { get; set; } = string.Empty;
        public string AccountName { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string TransferContent { get; set; } = string.Empty;
        public string QrImageUrl { get; set; } = string.Empty;
    }

    public class CreateOrderResponse
    {
        public int Id { get; set; }
        public int? UserId { get; set; }
        public string? OrderNumber { get; set; }
        public string? UserEmail { get; set; }
        public string? Items { get; set; }
        public decimal Total { get; set; }
        public decimal Subtotal { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal ShippingFee { get; set; }
        public decimal TaxAmount { get; set; }
        public string? ShippingAddress { get; set; }
        public string? PaymentMethod { get; set; }
        public string? Topping { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? Status { get; set; }
        public QrPaymentInfoResponse? QrPayment { get; set; }
    }
}
