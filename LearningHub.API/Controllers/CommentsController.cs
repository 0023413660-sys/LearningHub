using LearningHub.API.Data;
using LearningHub.API.DTOs;
using LearningHub.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CommentsController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public CommentsController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Lấy danh sách bình luận theo tài liệu
        [HttpGet("document/{documentId}")]
        public async Task<IActionResult> GetByDocument(
            int documentId)
        {
            var exists = await _context.Documents
                .AnyAsync(d =>
                    d.DocumentId == documentId &&
                    d.Status == "Approved");

            if (!exists)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài liệu"
                });
            }

            var comments = await _context.Comments
                .Where(c =>
                    c.DocumentId == documentId &&
                    c.IsVisible == true)
                .OrderByDescending(c => c.CreatedAt)
                .Select(c => new
                {
                    c.CommentId,
                    c.DocumentId,
                    c.UserId,
                    c.User.FullName,
                    c.Content,
                    c.CreatedAt
                })
                .ToListAsync();

            return Ok(comments);
        }

        // 2. Thêm bình luận
        [Authorize]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] CommentDto dto)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            if (!await _context.Users
                .AnyAsync(u => u.UserId == userId))
            {
                return Unauthorized();
            }

            if (string.IsNullOrWhiteSpace(dto.Content))
            {
                return BadRequest(new
                {
                    message = "Bình luận không được để trống"
                });
            }

            var document = await _context.Documents
                .FirstOrDefaultAsync(d =>
                    d.DocumentId == dto.DocumentId &&
                    d.Status == "Approved");

            if (document == null)
            {
                return NotFound(new
                {
                    message = "Tài liệu không tồn tại hoặc chưa được duyệt"
                });
            }

            var comment = new Comment
            {
                UserId = userId,
                DocumentId = dto.DocumentId,
                CourseId = null,
                Content = dto.Content.Trim(),
                CreatedAt = DateTime.Now,
                IsVisible = true
            };

            _context.Comments.Add(comment);
            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                message = "Thêm bình luận thành công",
                comment.CommentId,
                comment.DocumentId,
                comment.UserId,
                comment.Content,
                comment.CreatedAt,
                comment.IsVisible
            });
        }

        // 3. Chỉnh sửa bình luận
        [Authorize]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            int id, [FromBody] CommentUpdateDto dto)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var comment = await _context.Comments
                .FirstOrDefaultAsync(c =>
                    c.CommentId == id &&
                    c.DocumentId != null &&
                    c.IsVisible == true);

            if (comment == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy bình luận"
                });
            }

            if (comment.UserId != userId)
            {
                return StatusCode(403, new
                {
                    message = "Bạn không có quyền sửa bình luận này"
                });
            }

            if (!await _context.Documents.AnyAsync(d =>
                d.DocumentId == comment.DocumentId &&
                d.Status == "Approved"))
            {
                return NotFound(new
                {
                    message = "Tài liệu không còn khả dụng"
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Content))
            {
                return BadRequest(new
                {
                    message = "Bình luận không được để trống"
                });
            }

            comment.Content = dto.Content.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật bình luận thành công",
                comment.CommentId,
                comment.Content
            });
        }


        // 4. Xóa mềm bình luận
        [Authorize]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
                return Unauthorized();

            var isAdmin = User.IsInRole("Admin");

            var comment = await _context.Comments
                .FirstOrDefaultAsync(c => c.CommentId == id);

            if (comment == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy bình luận"
                });
            }

            // Sinh viên chỉ được xóa bình luận của mình
            // Admin được xóa bình luận của mọi người
            if (!isAdmin && comment.UserId != userId)
            {
                return StatusCode(403, new
                {
                    message = "Bạn không có quyền xóa bình luận này"
                });
            }

            comment.IsVisible = false;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Xóa bình luận thành công",
                comment.CommentId,
                comment.IsVisible
            });
        }


        // ==========================================
        // CÁC API DÀNH RIÊNG CHO ADMIN
        // ==========================================

        // 5. Lấy toàn bộ bình luận
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/all")]
        public async Task<IActionResult> GetAllAdmin(
            [FromQuery] string? keyword = null,
            [FromQuery] bool? isVisible = null,
            [FromQuery] int? documentId = null)
        {
            var query = _context.Comments
                .AsNoTracking()
                .AsQueryable();

            // Tìm kiếm bình luận
            if (!string.IsNullOrWhiteSpace(keyword))
            {
                keyword = keyword.Trim();

                query = query.Where(c =>
                    c.Content.Contains(keyword) ||
                    c.User.FullName.Contains(keyword) ||
                    c.User.Email.Contains(keyword) ||
                    (c.Document != null &&
                     c.Document.Title.Contains(keyword)));
            }

            // Lọc theo trạng thái
            if (isVisible.HasValue)
            {
                query = query.Where(c =>
                    c.IsVisible == isVisible.Value);
            }

            // Lọc theo tài liệu
            if (documentId.HasValue)
            {
                query = query.Where(c =>
                    c.DocumentId == documentId.Value);
            }

            var comments = await query
                .OrderByDescending(c => c.CreatedAt)
                .Select(c => new
                {
                    c.CommentId,
                    c.UserId,
                    c.User.FullName,
                    c.User.Email,

                    c.DocumentId,

                    DocumentTitle = c.Document != null
                        ? c.Document.Title
                        : null,

                    c.CourseId,

                    c.Content,
                    c.CreatedAt,
                    c.IsVisible
                })
                .ToListAsync();

            return Ok(comments);
        }

        // 6. Thống kê bình luận
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/statistics")]
        public async Task<IActionResult> GetStatistics()
        {
            var today = DateTime.Today;

            var totalComments = await _context.Comments
                .CountAsync();

            var visibleComments = await _context.Comments
                .CountAsync(c => c.IsVisible == true);

            var hiddenComments = await _context.Comments
                .CountAsync(c => c.IsVisible != true);

            var todayComments = await _context.Comments
                .CountAsync(c =>
                    c.CreatedAt >= today &&
                    c.CreatedAt < today.AddDays(1));

            return Ok(new
            {
                totalComments,
                visibleComments,
                hiddenComments,
                todayComments
            });
        }

        // 7. Ẩn hoặc khôi phục bình luận
        [Authorize(Roles = "Admin")]
        [HttpPut("admin/{id}/visibility")]
        public async Task<IActionResult> UpdateVisibility(
            int id,
            [FromBody] CommentVisibilityDto dto)
        {
            if (!dto.IsVisible.HasValue)
            {
                return BadRequest(new
                {
                    message = "Vui lòng cung cấp trạng thái bình luận"
                });
            }

            var comment = await _context.Comments
                .FirstOrDefaultAsync(c =>
                    c.CommentId == id);

            if (comment == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy bình luận"
                });
            }

            comment.IsVisible = dto.IsVisible.Value;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = dto.IsVisible.Value
                    ? "Khôi phục bình luận thành công"
                    : "Ẩn bình luận thành công",

                comment.CommentId,
                comment.IsVisible
            });
        }
    }

    // DTO cập nhật trạng thái bình luận
    public class CommentVisibilityDto
    {
        public bool? IsVisible { get; set; }
    }
}