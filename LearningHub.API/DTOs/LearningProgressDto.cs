using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class LearningProgressDto
    {
        [Range(1, int.MaxValue,
            ErrorMessage = "Bài giảng không hợp lệ")]
        public int LessonId { get; set; }

        public bool IsCompleted { get; set; }
    }
}