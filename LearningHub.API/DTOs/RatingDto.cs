using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class RatingDto
    {
        [Range(1, int.MaxValue,
            ErrorMessage = "Tài liệu không hợp lệ")]
        public int DocumentId { get; set; }

        [Range(1, 5,
            ErrorMessage = "Số sao phải từ 1 đến 5")]
        public int Stars { get; set; }

        [StringLength(2000)]
        public string? Review { get; set; }
    }

    public class RatingUpdateDto
    {
        [Range(1, 5,
            ErrorMessage = "Số sao phải từ 1 đến 5")]
        public int Stars { get; set; }

        [StringLength(2000)]
        public string? Review { get; set; }
    }
}