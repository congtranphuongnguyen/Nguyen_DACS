using System.ComponentModel.DataAnnotations;

namespace ProjectCoffee.Backend.DTOs
{
    public class ProductUpsertRequest
    {
        [Required(ErrorMessage = "Tên sản phẩm là bắt buộc.")]
        [StringLength(200, MinimumLength = 2, ErrorMessage = "Tên sản phẩm phải từ 2 đến 200 ký tự.")]
        public string ProductName { get; set; } = string.Empty;

        [Range(0, 100_000_000, ErrorMessage = "Giá sản phẩm phải từ 0 đến 100.000.000.")]
        public decimal Price { get; set; }

        [MaxLength(1000)]
        public string? ImageURL { get; set; }

        [MaxLength(2000)]
        public string? Description { get; set; }

        [MaxLength(100)]
        public string? CategoryName { get; set; }

        [MaxLength(100)]
        public string? Category { get; set; }

        public DateTime? RoastDate { get; set; }

        [Range(0, 100_000, ErrorMessage = "Số lượng tồn kho không hợp lệ.")]
        public int? StockQuantity { get; set; }

        public bool? IsSingleOrigin { get; set; }
        public bool? IsHidden { get; set; }
        public bool? IsSecret { get; set; }
        public bool? IsSoldOut { get; set; }

        [MaxLength(60)]
        public string? RoastLevel { get; set; }

        [MaxLength(100)]
        public string? Region { get; set; }

        [MaxLength(100)]
        public string? Label { get; set; }
    }
}

