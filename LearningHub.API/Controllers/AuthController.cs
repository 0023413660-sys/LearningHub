using Microsoft.AspNetCore.RateLimiting;
using LearningHub.API.Data;
using LearningHub.API.DTOs;
using LearningHub.API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly LearningHubContext _context;
        private readonly IConfiguration _configuration;

        public AuthController(
            LearningHubContext context,
            IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }

        // 1. Đăng ký tài khoản
        [AllowAnonymous]
        [EnableRateLimiting("AuthLimit")]
        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterDto dto)
        {
            var email = dto.Email.Trim().ToLowerInvariant();

            if (string.IsNullOrWhiteSpace(dto.FullName))
                return BadRequest(new
                {
                    message = "Họ tên không được để trống"
                });

            if (Encoding.UTF8.GetByteCount(dto.Password) > 72)
                return BadRequest(new
                {
                    message = "Mật khẩu không được vượt quá 72 byte"
                });

            if (await _context.Users.AnyAsync(u => u.Email == email))
                return Conflict(new
                {
                    message = "Email đã được sử dụng"
                });

            var role = await _context.Roles
                .FirstOrDefaultAsync(r => r.RoleName == "Student");

            if (role == null)
                return StatusCode(500, new
                {
                    message = "Chưa cấu hình quyền Student"
                });

            var user = new User
            {
                FullName = dto.FullName.Trim(),
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                RoleId = role.RoleId,
                IsActive = true,
                CreatedAt = DateTime.Now
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                message = "Đăng ký tài khoản thành công",
                userId = user.UserId,
                fullName = user.FullName,
                email = user.Email,
                role = role.RoleName
            });
        }

        // 2. Đăng nhập tài khoản
        [AllowAnonymous]
        [EnableRateLimiting("AuthLimit")]
        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto dto)
        {
            var email = dto.Email.Trim().ToLowerInvariant();

            if (Encoding.UTF8.GetByteCount(dto.Password) > 72)
                return Unauthorized(new
                {
                    message = "Email hoặc mật khẩu không chính xác"
                });

            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.Email == email);

            if (user == null ||
                !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
                return Unauthorized(new
                {
                    message = "Email hoặc mật khẩu không chính xác"
                });

            if (!user.IsActive)
                return StatusCode(403, new
                {
                    message = "Tài khoản đã bị khóa"
                });

            var role = await _context.Roles
                .FirstOrDefaultAsync(r => r.RoleId == user.RoleId);

            if (role == null)
                return StatusCode(500, new
                {
                    message = "Quyền người dùng không hợp lệ"
                });

            return Ok(new
            {
                message = "Đăng nhập thành công",
                token = GenerateJwtToken(user, role.RoleName),
                userId = user.UserId,
                fullName = user.FullName,
                email = user.Email,
                role = role.RoleName
            });
        }

        // 3. Tạo JWT Token
        private string GenerateJwtToken(User user, string roleName)
        {
            var claims = new[]
            {
                new Claim(
                    ClaimTypes.NameIdentifier,
                    user.UserId.ToString()),

                new Claim(
                    ClaimTypes.Name,
                    user.FullName),

                new Claim(
                    ClaimTypes.Email,
                    user.Email),

                new Claim(
                    ClaimTypes.Role,
                    roleName),

                new Claim(
                    JwtRegisteredClaimNames.Jti,
                    Guid.NewGuid().ToString())
            };

            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(
                    _configuration["Jwt:Key"]!)
            );

            var credentials = new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256
            );

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(
                    _configuration.GetValue<int>("Jwt:ExpireMinutes")
                ),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler()
                .WriteToken(token);
        }

        // 4. Kiểm tra tài khoản đang đăng nhập
        [Authorize]
        [HttpGet("me")]
        public IActionResult GetCurrentUser()
        {
            return Ok(new
            {
                userId = User.FindFirstValue(
                    ClaimTypes.NameIdentifier),

                fullName = User.FindFirstValue(
                    ClaimTypes.Name),

                email = User.FindFirstValue(
                    ClaimTypes.Email),

                role = User.FindFirstValue(
                    ClaimTypes.Role)
            });
        }

        // 5. Kiểm tra quyền Admin
        [Authorize(Roles = "Admin")]
        [HttpGet("admin-test")]
        public IActionResult AdminTest()
        {
            return Ok(new
            {
                message = "Bạn có quyền quản trị hệ thống"
            });
        }

        // 6. Đổi mật khẩu
        [Authorize]
        [HttpPut("change-password")]
        public async Task<IActionResult> ChangePassword(
            [FromBody] ChangePasswordDto dto)
        {
            if (!int.TryParse(
                User.FindFirstValue(ClaimTypes.NameIdentifier),
                out int userId))
                return Unauthorized();

            var user = await _context.Users
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (user == null || !user.IsActive)
                return Unauthorized(new
                {
                    message = "Tài khoản không hợp lệ hoặc đã bị khóa"
                });

            if (Encoding.UTF8.GetByteCount(dto.CurrentPassword) > 72 ||
                Encoding.UTF8.GetByteCount(dto.NewPassword) > 72)
                return BadRequest(new
                {
                    message = "Mật khẩu không được vượt quá 72 byte"
                });

            if (string.IsNullOrWhiteSpace(dto.NewPassword))
                return BadRequest(new
                {
                    message = "Mật khẩu mới không được để trống"
                });

            if (!BCrypt.Net.BCrypt.Verify(
                dto.CurrentPassword, user.PasswordHash))
                return BadRequest(new
                {
                    message = "Mật khẩu hiện tại không chính xác"
                });

            if (dto.NewPassword != dto.ConfirmPassword)
                return BadRequest(new
                {
                    message = "Mật khẩu xác nhận không khớp"
                });

            if (dto.CurrentPassword == dto.NewPassword)
                return BadRequest(new
                {
                    message = "Mật khẩu mới phải khác mật khẩu hiện tại"
                });

            user.PasswordHash =
                BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Đổi mật khẩu thành công"
            });
        }
    }
}