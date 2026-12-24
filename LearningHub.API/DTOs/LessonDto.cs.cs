using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class LessonDto
    {
        [Range(1, int.MaxValue,
            ErrorMessage = "Khóa học không hợp lệ")]
        public int CourseId { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập tiêu đề")]
        [StringLength(255)]
        public string Title { get; set; } = "";

        public string? Content { get; set; }

        [StringLength(500)]
        [Url(ErrorMessage = "Đường dẫn video không hợp lệ")]
        public string? VideoUrl { get; set; }

        [StringLength(500)]
        [Url(ErrorMessage = "Đường dẫn tài liệu không hợp lệ")]
        public string? AttachmentUrl { get; set; }

        [Range(0, int.MaxValue,
            ErrorMessage = "Thời lượng không hợp lệ")]
        public int? Duration { get; set; }

        [Range(1, int.MaxValue,
            ErrorMessage = "Thứ tự bài giảng không hợp lệ")]
        public int SortOrder { get; set; } = 1;
    }
}