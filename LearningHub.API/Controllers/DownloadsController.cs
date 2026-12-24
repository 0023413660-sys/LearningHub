using LearningHub.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class DownloadsController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public DownloadsController(LearningHubContext context)
        {
            _context = context;
        }

        private int GetUserId()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            return int.TryParse(claim, out int id)
                ? id : 0;
        }

        // 1. Lịch sử tải tài liệu cá nhân
        [HttpGet("my-history")]
        public async Task<IActionResult> GetMyHistory(
            string? keyword)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var query = _context.Downloads
                .AsNoTracking()
                .Where(d => d.UserId == userId);

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                keyword = keyword.Trim();

                query = query.Where(d =>
                    d.Document.Title.Contains(keyword));
            }

            var downloads = await query
                .OrderByDescending(d => d.DownloadedAt)
                .ThenByDescending(d => d.DownloadId)
                .Select(d => new
                {
                    d.DownloadId,
                    d.DocumentId,
                    Title = d.Document.Title,
                    d.Document.Description,
                    d.Document.FileType,
                    d.Document.FileSize,
                    SubjectName =
                        d.Document.Subject.SubjectName,
                    d.Document.Status,
                    d.DownloadedAt,
                    CanDownload =
                        d.Document.Status == "Approved"
                })
                .ToListAsync();

            return Ok(new
            {
                totalDownloads = downloads.Count,
                downloads
            });
        }

        // 2. Thống kê tải tài liệu cá nhân
        [HttpGet("my-statistics")]
        public async Task<IActionResult> GetMyStatistics()
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var query = _context.Downloads
                .Where(d => d.UserId == userId);

            var today = DateTime.Today;
            var tomorrow = today.AddDays(1);

            var monthStart = new DateTime(
                today.Year, today.Month, 1);

            var nextMonth = monthStart.AddMonths(1);

            int totalDownloads = await query.CountAsync();

            int uniqueDocuments = await query
                .Select(d => d.DocumentId)
                .Distinct()
                .CountAsync();

            int downloadsToday = await query
                .CountAsync(d =>
                    d.DownloadedAt >= today &&
                    d.DownloadedAt < tomorrow);

            int downloadsThisMonth = await query
                .CountAsync(d =>
                    d.DownloadedAt >= monthStart &&
                    d.DownloadedAt < nextMonth);

            return Ok(new
            {
                totalDownloads,
                uniqueDocuments,
                downloadsToday,
                downloadsThisMonth
            });
        }

        // 3. Admin xem toàn bộ lịch sử tải
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/all")]
        public async Task<IActionResult> GetAll(
            string? keyword,
            int? userId,
            int? documentId,
            DateTime? fromDate,
            DateTime? toDate,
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

            if (fromDate.HasValue && toDate.HasValue &&
                fromDate.Value.Date > toDate.Value.Date)
            {
                return BadRequest(new
                {
                    message = "Khoảng thời gian không hợp lệ"
                });
            }

            var query = _context.Downloads.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                keyword = keyword.Trim();

                query = query.Where(d =>
                    d.Document.Title.Contains(keyword) ||
                    d.User.FullName.Contains(keyword) ||
                    d.User.Email.Contains(keyword));
            }

            if (userId.HasValue)
            {
                query = query.Where(d =>
                    d.UserId == userId.Value);
            }

            if (documentId.HasValue)
            {
                query = query.Where(d =>
                    d.DocumentId == documentId.Value);
            }

            if (fromDate.HasValue)
            {
                var start = fromDate.Value.Date;

                query = query.Where(d =>
                    d.DownloadedAt >= start);
            }

            if (toDate.HasValue)
            {
                query = query.Where(d =>
                    d.DownloadedAt.HasValue &&
                    d.DownloadedAt.Value.Date <=
                        toDate.Value.Date);
            }

            int totalDownloads = await query.CountAsync();

            var downloads = await query
                .OrderByDescending(d => d.DownloadedAt)
                .ThenByDescending(d => d.DownloadId)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(d => new
                {
                    d.DownloadId,
                    d.UserId,
                    FullName = d.User.FullName,
                    Email = d.User.Email,
                    d.DocumentId,
                    Title = d.Document.Title,
                    d.Document.FileType,
                    d.DownloadedAt
                })
                .ToListAsync();

            return Ok(new
            {
                totalDownloads,
                page,
                pageSize,
                totalPages = (int)Math.Ceiling(
                    totalDownloads / (double)pageSize),
                downloads
            });
        }

        // 4. Thống kê lượt tải toàn hệ thống
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/statistics")]
        public async Task<IActionResult> GetStatistics()
        {
            var today = DateTime.Today;
            var tomorrow = today.AddDays(1);

            var monthStart = new DateTime(
                today.Year, today.Month, 1);

            var nextMonth = monthStart.AddMonths(1);

            int totalDownloads = await _context.Downloads
                .CountAsync();

            int totalUsers = await _context.Downloads
                .Select(d => d.UserId)
                .Distinct()
                .CountAsync();

            int totalDocuments = await _context.Downloads
                .Select(d => d.DocumentId)
                .Distinct()
                .CountAsync();

            int downloadsToday = await _context.Downloads
                .CountAsync(d =>
                    d.DownloadedAt >= today &&
                    d.DownloadedAt < tomorrow);

            int downloadsThisMonth =
                await _context.Downloads
                .CountAsync(d =>
                    d.DownloadedAt >= monthStart &&
                    d.DownloadedAt < nextMonth);

            return Ok(new
            {
                totalDownloads,
                totalUsers,
                totalDocuments,
                downloadsToday,
                downloadsThisMonth
            });
        }

        // 5. Tài liệu được tải nhiều nhất
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/top-documents")]
        public async Task<IActionResult> GetTopDocuments(
            int top = 10)
        {
            if (top < 1 || top > 100)
            {
                return BadRequest(new
                {
                    message = "Top phải nằm trong khoảng 1 đến 100"
                });
            }

            var documents = await _context.Documents
                .AsNoTracking()
                .Where(d => d.Downloads.Any())
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    SubjectName = d.Subject.SubjectName,
                    TotalDownloads = d.Downloads.Count(),
                    d.Status
                })
                .OrderByDescending(d => d.TotalDownloads)
                .ThenBy(d => d.DocumentId)
                .Take(top)
                .ToListAsync();

            return Ok(documents);
        }
    }
}