using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class NotificationDto
    {
        [Range(1, int.MaxValue,
            ErrorMessage = "Người dùng không hợp lệ")]
        public int UserId { get; set; }

        [Required]
        [StringLength(255)]
        public string Title { get; set; } = null!;

        [Required]
        [StringLength(2000)]
        public string Content { get; set; } = null!;
    }

    public class BroadcastNotificationDto
    {
        [Required]
        [StringLength(255)]
        public string Title { get; set; } = null!;

        [Required]
        [StringLength(2000)]
        public string Content { get; set; } = null!;
    }
}