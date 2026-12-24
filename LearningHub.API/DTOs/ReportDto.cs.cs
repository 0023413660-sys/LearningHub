using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class ReportDto
    {
        [Range(1, int.MaxValue)]
        public int? DocumentId { get; set; }

        [Range(1, int.MaxValue)]
        public int? CommentId { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập lý do báo cáo")]
        [StringLength(2000,
            ErrorMessage = "Lý do tối đa 2000 ký tự")]
        public string Reason { get; set; } = "";
    }
}