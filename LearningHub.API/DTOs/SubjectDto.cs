using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class SubjectDto
    {
        [Required(ErrorMessage = "Tên môn học không được để trống")]
        public string SubjectName { get; set; } = string.Empty;

        public string? Description { get; set; }
    }
}