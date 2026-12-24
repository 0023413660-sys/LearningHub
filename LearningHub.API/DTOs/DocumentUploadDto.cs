using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace LearningHub.API.DTOs
{
    public class DocumentUploadDto : DocumentDto
    {
        [Required(ErrorMessage = "Vui lòng chọn tài liệu")]
        public IFormFile File { get; set; } = null!;
    }
}