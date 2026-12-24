using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class EnrollmentDto
    {
        [Range(1, int.MaxValue,
            ErrorMessage = "Khóa học không hợp lệ")]
        public int CourseId { get; set; }
    }
}