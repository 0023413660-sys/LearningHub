using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class DocumentDto
    {
        [Required(ErrorMessage = "Vui lòng nhập tiêu đề")]
        [StringLength(255)]
        public string Title { get; set; } = "";

        public string? Description { get; set; }

        [Range(1, int.MaxValue,
            ErrorMessage = "Vui lòng chọn môn học")]
        public int SubjectId { get; set; }

        [Range(1, int.MaxValue,
            ErrorMessage = "Vui lòng chọn danh mục")]
        public int CategoryId { get; set; }
    }
}