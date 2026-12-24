
using LearningHub.API.Data;
using LearningHub.API.DTOs;
using LearningHub.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.IO;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class UsersController : ControllerBase
    {
        private readonly LearningHubContext _context;
        private readonly IWebHostEnvironment _environment;

        public UsersController(
            LearningHubContext context,
            IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        private int GetUserId()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            return int.TryParse(claim, out int id) ? id : 0;
        }

        // Thư mục lưu ảnh đại diện
        private string GetAvatarFolder()
        {
            // Lấy chính xác thư mục wwwroot của project API
            string folder = Path.Combine(
                _environment.ContentRootPath,
                "wwwroot",
                "uploads",
                "avatars"
            );

            // Tự động tạo thư mục nếu chưa tồn tại
            Directory.CreateDirectory(folder);

            return folder;
        }

        // Xóa ảnh đại diện cũ
        private void DeleteOldAvatar(string? avatar)
        {
            if (string.IsNullOrWhiteSpace(avatar))
                return;

            const string prefix = "/uploads/avatars/";

            if (!avatar.StartsWith(
                prefix, StringComparison.OrdinalIgnoreCase))
                return;

            string fileName = Path.GetFileName(avatar);

            string path = Path.Combine(
                GetAvatarFolder(), fileName);

            if (System.IO.File.Exists(path))
                System.IO.File.Delete(path);
        }

        // 1. Danh sách người dùng
        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetUsers(
            string? keyword,
            int? roleId,
            bool? isActive,
            int page = 1,
            int pageSize = 10)
        {
            if (page < 1 || pageSize < 1 ||
                pageSize > 100 ||
                (long)(page - 1) * pageSize > int.MaxValue)
            {
                return BadRequest(new
                {
                    message = "Thông số phân trang không hợp lệ"
                });
            }

            var query = _context.Users.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                keyword = keyword.Trim();

                query = query.Where(u =>
                    u.FullName.Contains(keyword) ||
                    u.Email.Contains(keyword));
            }

            if (roleId.HasValue)
                query = query.Where(u => u.RoleId == roleId.Value);

            if (isActive.HasValue)
                query = query.Where(u => u.IsActive == isActive.Value);

            int totalUsers = await query.CountAsync();

            var users = await query
                .OrderByDescending(u => u.CreatedAt)
                .ThenByDescending(u => u.UserId)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(u => new
                {
                    u.UserId,
                    u.FullName,
                    u.Email,
                    u.Avatar,
                    u.RoleId,
                    u.IsActive,
                    u.CreatedAt
                })
                .ToListAsync();

            return Ok(new
            {
                totalUsers,
                page,
                pageSize,
                totalPages = (int)Math.Ceiling(
                    totalUsers / (double)pageSize),
                users
            });
        }

        // 2. Chi tiết người dùng
        [Authorize(Roles = "Admin")]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var user = await _context.Users
                .Where(u => u.UserId == id)
                .Select(u => new
                {
                    u.UserId,
                    u.FullName,
                    u.Email,
                    u.Avatar,
                    u.RoleId,
                    u.IsActive,
                    u.CreatedAt,
                    TotalDocuments = u.Documents.Count(),
                    TotalDownloads = u.Downloads.Count(),
                    TotalEnrollments = u.Enrollments.Count(),
                    TotalComments = u.Comments.Count(),
                    TotalRatings = u.Ratings.Count(),
                    TotalFavorites = u.Favorites.Count()
                })
                .FirstOrDefaultAsync();

            if (user == null)
                return NotFound(new
                {
                    message = "Người dùng không tồn tại"
                });

            return Ok(user);
        }

        // 3. Xem thông tin cá nhân
        [HttpGet("me")]
        public async Task<IActionResult> GetMyProfile()
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var user = await _context.Users
                .Where(u => u.UserId == userId && u.IsActive)
                .Select(u => new
                {
                    u.UserId,
                    u.FullName,
                    u.Email,
                    u.Avatar,
                    u.RoleId,
                    u.IsActive,
                    u.CreatedAt,
                    TotalDocuments = u.Documents.Count(),
                    TotalCourses = u.Enrollments.Count(),
                    TotalDownloads = u.Downloads.Count()
                })
                .FirstOrDefaultAsync();

            if (user == null)
                return Unauthorized();

            return Ok(user);
        }

        // 4. Cập nhật thông tin cá nhân
        [HttpPut("profile")]
        public async Task<IActionResult> UpdateProfile(
            [FromBody] UpdateProfileDto dto)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var user = await _context.Users
                .FirstOrDefaultAsync(u =>
                    u.UserId == userId && u.IsActive);

            if (user == null)
                return Unauthorized();

            if (string.IsNullOrWhiteSpace(dto.FullName))
                return BadRequest(new
                {
                    message = "Họ tên không được để trống"
                });

            user.FullName = dto.FullName.Trim();

            // Giữ nguyên cách cập nhật Avatar theo DTO cũ


            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật thông tin thành công",
                user.UserId,
                user.FullName,
                user.Email,
                user.Avatar
            });
        }


        // 5. Upload ảnh đại diện dùng chung cho Admin và Sinh viên
        [HttpPost("avatar")]
[Consumes("multipart/form-data")]
public async Task<IActionResult> UploadAvatar(IFormFile avatar)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized(new { message = "Không xác định được tài khoản" });

            if (avatar == null || avatar.Length == 0)
                return BadRequest(new { message = "Vui lòng chọn ảnh đại diện" });

            // Giới hạn 2MB
            if (avatar.Length > 2 * 1024 * 1024)
                return BadRequest(new { message = "Ảnh không được vượt quá 2MB" });

            // Kiểm tra định dạng ảnh
            var allowedTypes = new Dictionary<string, string>
    {
        { ".jpg", "image/jpeg" },
        { ".jpeg", "image/jpeg" },
        { ".png", "image/png" },
        { ".webp", "image/webp" }
    };

            string extension = Path.GetExtension(avatar.FileName)
                .ToLowerInvariant();

            if (!allowedTypes.TryGetValue(extension, out string? expectedType) ||
                !string.Equals(
                    avatar.ContentType,
                    expectedType,
                    StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new
                {
                    message = "Chỉ chấp nhận ảnh JPG, JPEG, PNG hoặc WEBP"
                });
            }

            // Lấy tài khoản hiện tại
            var user = await _context.Users.FirstOrDefaultAsync(
                u => u.UserId == userId && u.IsActive);

            if (user == null)
                return Unauthorized(new { message = "Tài khoản không tồn tại hoặc đã bị khóa" });

            // Tạo thư mục lưu ảnh
            string folder = GetAvatarFolder();
            Directory.CreateDirectory(folder);

            string fileName = $"{userId}_{Guid.NewGuid():N}{extension}";
            string filePath = Path.Combine(folder, fileName);

            // Lưu ảnh
            try
            {
                using (var stream = new FileStream(
                    filePath,
                    FileMode.CreateNew,
                    FileAccess.Write))
                {
                    await avatar.CopyToAsync(stream);
                }

                string? oldAvatar = user.Avatar;

                // Cập nhật đường dẫn ảnh vào SQL Server
                user.Avatar = $"/uploads/avatars/{fileName}";

                await _context.SaveChangesAsync();

                // Xóa ảnh cũ sau khi cập nhật thành công
                DeleteOldAvatar(oldAvatar);

                return Ok(new
                {
                    message = "Cập nhật ảnh đại diện thành công",
                    userId = user.UserId,
                    fullName = user.FullName,
                    avatar = user.Avatar
                });
            }
            catch (Exception ex)
            {
                if (System.IO.File.Exists(filePath))
                    System.IO.File.Delete(filePath);

                return StatusCode(500, new
                {
                    message = "Không thể cập nhật ảnh đại diện",
                    error = ex.Message
                });
            }
        }


        // 6. Xóa ảnh đại diện
        [HttpDelete("avatar")]
        public async Task<IActionResult> RemoveAvatar()
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var user = await _context.Users
                .FirstOrDefaultAsync(u =>
                    u.UserId == userId && u.IsActive);

            if (user == null)
                return Unauthorized();

            string? oldAvatar = user.Avatar;

            user.Avatar = null;

            await _context.SaveChangesAsync();

            DeleteOldAvatar(oldAvatar);

            return Ok(new
            {
                message = "Xóa ảnh đại diện thành công",
                user.UserId,
                avatar = user.Avatar
            });
        }

        // 7. Khóa hoặc mở khóa tài khoản
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/status")]
        public async Task<IActionResult> UpdateStatus(
            int id,
            [FromBody] UpdateUserStatusDto dto)
        {
            int adminId = GetUserId();

            if (adminId <= 0)
                return Unauthorized();

            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.UserId == id);

            if (user == null)
                return NotFound(new
                {
                    message = "Người dùng không tồn tại"
                });

            if (user.UserId == adminId || user.RoleId == 1)
                return BadRequest(new
                {
                    message = "Không thể khóa tài khoản Admin"
                });

            if (dto.IsActive == null)
                return BadRequest(new
                {
                    message = "Trạng thái không hợp lệ"
                });

            user.IsActive = dto.IsActive.Value;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = user.IsActive
                    ? "Mở khóa tài khoản thành công"
                    : "Khóa tài khoản thành công",
                user.UserId,
                user.FullName,
                user.IsActive
            });
        }

        // 8. Thay đổi quyền người dùng
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/role")]
        public async Task<IActionResult> UpdateRole(
            int id,
            [FromBody] UpdateUserRoleDto dto)
        {
            int adminId = GetUserId();

            if (adminId <= 0)
                return Unauthorized();

            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.UserId == id);

            if (user == null)
                return NotFound(new
                {
                    message = "Người dùng không tồn tại"
                });

            if (user.UserId == adminId || user.RoleId == 1)
                return BadRequest(new
                {
                    message = "Không thể thay đổi quyền tài khoản Admin"
                });

            if (dto.RoleId == 1)
                return BadRequest(new
                {
                    message = "Không được cấp quyền Admin qua API này"
                });

            bool roleExists = await _context.Set<Role>()
                .AnyAsync(r => r.RoleId == dto.RoleId);

            if (!roleExists)
                return NotFound(new
                {
                    message = "Quyền người dùng không tồn tại"
                });

            user.RoleId = dto.RoleId;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật quyền thành công",
                user.UserId,
                user.FullName,
                user.RoleId
            });
        }

        // 9. Danh sách quyền
        [Authorize(Roles = "Admin")]
        [HttpGet("roles")]
        public async Task<IActionResult> GetRoles()
        {
            var roles = await _context.Set<Role>()
                .AsNoTracking()
                .OrderBy(r => r.RoleId)
                .ToListAsync();

            return Ok(roles);
        }

        // 10. Thống kê người dùng
        [Authorize(Roles = "Admin")]
        [HttpGet("statistics")]
        public async Task<IActionResult> GetStatistics()
        {
            int totalUsers = await _context.Users.CountAsync();

            int totalAdmins = await _context.Users
                .CountAsync(u => u.RoleId == 1);

            int totalStudents = await _context.Users
                .CountAsync(u => u.RoleId == 3);

            int activeUsers = await _context.Users
                .CountAsync(u => u.IsActive);

            int lockedUsers = await _context.Users
                .CountAsync(u => !u.IsActive);

            return Ok(new
            {
                totalUsers,
                totalAdmins,
                totalStudents,
                activeUsers,
                lockedUsers,
                otherUsers = totalUsers -
                    totalAdmins - totalStudents
            });
        }
    }
}
