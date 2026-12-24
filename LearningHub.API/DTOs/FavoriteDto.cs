using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class FavoriteDto
    {
        [Range(1, int.MaxValue,
            ErrorMessage = "Tài liệu không hợp lệ")]
        public int DocumentId { get; set; }
    }
}