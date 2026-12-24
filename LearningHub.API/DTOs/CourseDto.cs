using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class CourseDto
    {
        [Required(ErrorMessage = "Vui lòng nhập tên khóa học")]
        [StringLength(255)]
        public string CourseName { get; set; } = "";

        public string? Description { get; set; }

        [StringLength(500)]
        public string? Thumbnail { get; set; }

        [Range(1, int.MaxValue,
            ErrorMessage = "Môn học không hợp lệ")]
        public int SubjectId { get; set; }
    }
}