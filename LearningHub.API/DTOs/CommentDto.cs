using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class CommentDto
    {
        [Range(1, int.MaxValue,
            ErrorMessage = "Tài liệu không hợp lệ")]
        public int DocumentId { get; set; }

        [Required(ErrorMessage = "Vui lòng nhập bình luận")]
        [StringLength(2000,
            ErrorMessage = "Bình luận tối đa 2000 ký tự")]
        public string Content { get; set; } = "";
    }

    public class CommentUpdateDto
    {
        [Required(ErrorMessage = "Vui lòng nhập bình luận")]
        [StringLength(2000,
            ErrorMessage = "Bình luận tối đa 2000 ký tự")]
        public string Content { get; set; } = "";
    }
}