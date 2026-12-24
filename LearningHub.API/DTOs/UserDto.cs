using System.ComponentModel.DataAnnotations;

namespace LearningHub.API.DTOs
{
    public class UpdateProfileDto
    {
        [Required]
        [StringLength(100)]
        public string FullName { get; set; } = null!;

        [StringLength(500)]
        public string? Avatar { get; set; }
    }

    public class UpdateUserStatusDto
    {
        [Required]
        public bool? IsActive { get; set; }
    }

    public class UpdateUserRoleDto
    {
        [Range(1, int.MaxValue)]
        public int RoleId { get; set; }
    }
}