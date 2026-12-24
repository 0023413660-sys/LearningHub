using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class MessageDto
    {
        [Range(1, int.MaxValue,
            ErrorMessage = "Người nhận không hợp lệ")]
        public int ReceiverId { get; set; }

        [Required(ErrorMessage = "Nội dung không được để trống")]
        [StringLength(2000,
            ErrorMessage = "Tin nhắn tối đa 2000 ký tự")]
        public string Content { get; set; } = null!;
    }
}