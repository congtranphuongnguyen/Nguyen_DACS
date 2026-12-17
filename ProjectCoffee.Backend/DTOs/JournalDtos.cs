using System.ComponentModel.DataAnnotations;

namespace ProjectCoffee.Backend.DTOs
{
    public class CreateJournalRequest
    {
        [Range(1, int.MaxValue, ErrorMessage = "ProductId không hợp lệ.")]
        public int ProductId { get; set; }

        public int? OrderId { get; set; }

        [Range(1, 5, ErrorMessage = "Đánh giá phải từ 1 đến 5 sao.")]
        public int Rating { get; set; }

        [MaxLength(1000, ErrorMessage = "Ghi chú không được vượt quá 1000 ký tự.")]
        public string? Note { get; set; }
    }
}

