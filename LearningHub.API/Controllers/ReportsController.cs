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
    [Authorize]
    public class ReportsController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public ReportsController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Gửi báo cáo vi phạm
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] ReportDto dto)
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

            if (string.IsNullOrWhiteSpace(dto.Reason))
            {
                return BadRequest(new
                {
                    message = "Vui lòng nhập lý do báo cáo"
                });
            }

            // Chỉ được báo cáo một đối tượng
            if (dto.DocumentId.HasValue ==
                dto.CommentId.HasValue)
            {
                return BadRequest(new
                {
                    message = "Chỉ được chọn một tài liệu hoặc một bình luận"
                });
            }

            // Kiểm tra tài liệu
            if (dto.DocumentId.HasValue)
            {
                var document = await _context.Documents
                    .FirstOrDefaultAsync(d =>
                        d.DocumentId == dto.DocumentId &&
                        d.Status == "Approved");

                if (document == null)
                {
                    return NotFound(new
                    {
                        message = "Không tìm thấy tài liệu"
                    });
                }

                if (document.UserId == userId)
                {
                    return BadRequest(new
                    {
                        message = "Không thể báo cáo tài liệu của chính mình"
                    });
                }
            }

            // Kiểm tra bình luận
            if (dto.CommentId.HasValue)
            {
                var comment = await _context.Comments
                    .FirstOrDefaultAsync(c =>
                        c.CommentId == dto.CommentId.Value &&
                        c.IsVisible == true);

                if (comment == null)
                {
                    return NotFound(new
                    {
                        message = "Không tìm thấy bình luận hoặc bình luận đã bị ẩn"
                    });
                }

                // Không cho phép tự báo cáo bình luận của mình
                if (comment.UserId == userId)
                {
                    return BadRequest(new
                    {
                        message = "Không thể báo cáo bình luận của chính mình"
                    });
                }
            }

            // Kiểm tra báo cáo trùng
            var exists = await _context.Reports
                .AnyAsync(r =>
                    r.UserId == userId &&
                    r.DocumentId == dto.DocumentId &&
                    r.CommentId == dto.CommentId &&
                    r.CourseId == null &&
                    r.Status == "Pending");

            if (exists)
            {
                return Conflict(new
                {
                    message = "Bạn đã gửi báo cáo cho nội dung này"
                });
            }

            var report = new Report
            {
                UserId = userId,
                DocumentId = dto.DocumentId,
                CommentId = dto.CommentId,
                CourseId = null,
                Reason = dto.Reason.Trim(),
                Status = "Pending",
                CreatedAt = DateTime.Now
            };

            _context.Reports.Add(report);
            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                message = "Gửi báo cáo thành công",
                report.ReportId,
                report.UserId,
                report.DocumentId,
                report.CommentId,
                report.Reason,
                report.Status,
                report.CreatedAt
            });
        }

        // 2. Xem báo cáo của cá nhân
        [HttpGet("my-reports")]
        public async Task<IActionResult> GetMyReports()
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var reports = await _context.Reports
                .Where(r => r.UserId == userId)
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new
                {
                    r.ReportId,
                    r.DocumentId,
                    r.CommentId,
                    r.CourseId,
                    r.Reason,
                    r.Status,
                    r.CreatedAt
                })
                .ToListAsync();

            return Ok(reports);
        }

        // 3. Admin xem tất cả báo cáo
        [Authorize(Roles = "Admin")]
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var reports = await _context.Reports
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new
                {
                    r.ReportId,
                    r.UserId,
                    r.User.FullName,
                    r.DocumentId,
                    r.CommentId,
                    r.CourseId,
                    r.Reason,
                    r.Status,
                    r.CreatedAt
                })
                .ToListAsync();

            return Ok(reports);
        }

        // 4. Admin xem chi tiết báo cáo
        [Authorize(Roles = "Admin")]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var report = await _context.Reports
                .Where(r => r.ReportId == id)
                .Select(r => new
                {
                    r.ReportId,
                    r.UserId,
                    r.User.FullName,
                    r.DocumentId,
                    DocumentTitle = r.Document != null
                        ? r.Document.Title : null,
                    DocumentStatus = r.Document != null
                        ? r.Document.Status : null,
                    r.CommentId,
                    CommentContent = r.Comment != null
                        ? r.Comment.Content : null,
                    r.CourseId,
                    r.Reason,
                    r.Status,
                    r.CreatedAt
                })
                .FirstOrDefaultAsync();

            if (report == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy báo cáo"
                });
            }

            return Ok(report);
        }

        // 5. Admin xem báo cáo chờ xử lý
        [Authorize(Roles = "Admin")]
        [HttpGet("pending")]
        public async Task<IActionResult> GetPending()
        {
            var reports = await _context.Reports
                .Where(r => r.Status == "Pending")
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new
                {
                    r.ReportId,
                    r.UserId,
                    r.User.FullName,
                    r.DocumentId,
                    r.CommentId,
                    r.CourseId,
                    r.Reason,
                    r.Status,
                    r.CreatedAt
                })
                .ToListAsync();

            return Ok(reports);
        }

        // 6. Admin chấp nhận báo cáo
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/resolve")]
        public async Task<IActionResult> Resolve(int id)
        {
            var report = await _context.Reports
                .Include(r => r.Document)
                .Include(r => r.Comment)
                .FirstOrDefaultAsync(r =>
                    r.ReportId == id);

            if (report == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy báo cáo"
                });
            }

            if (report.Status != "Pending")
            {
                return BadRequest(new
                {
                    message = "Báo cáo này đã được xử lý"
                });
            }

            if (report.CourseId.HasValue)
            {
                return BadRequest(new
                {
                    message = "Chưa hỗ trợ xử lý báo cáo khóa học"
                });
            }

            // Ẩn tài liệu vi phạm
            if (report.Document != null)
            {
                if (report.Document.Status != "Deleted")
                {
                    report.Document.Status = "Rejected";
                }
            }
            // Ẩn bình luận vi phạm
            else if (report.Comment != null)
            {
                report.Comment.IsVisible = false;
            }
            else
            {
                return NotFound(new
                {
                    message = "Không tìm thấy nội dung vi phạm"
                });
            }

            report.Status = "Resolved";

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Đã xử lý báo cáo vi phạm",
                report.ReportId,
                report.Status
            });
        }

        // 7. Admin từ chối báo cáo
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}/reject")]
        public async Task<IActionResult> Reject(int id)
        {
            var report = await _context.Reports
                .FirstOrDefaultAsync(r =>
                    r.ReportId == id);

            if (report == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy báo cáo"
                });
            }

            if (report.Status != "Pending")
            {
                return BadRequest(new
                {
                    message = "Báo cáo này đã được xử lý"
                });
            }

            report.Status = "Rejected";

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Đã từ chối báo cáo",
                report.ReportId,
                report.Status
            });
        }
    }
}