using LearningHub.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class DashboardController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public DashboardController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Thống kê tổng quan hệ thống
        [HttpGet("overview")]
        public async Task<IActionResult> GetOverview()
        {
            var totalUsers = await _context.Users.CountAsync();

            var totalStudents = await _context.Users
                .CountAsync(u => u.RoleId == 3);

            var totalAdmins = await _context.Users
                .CountAsync(u => u.RoleId == 1);

            var activeUsers = await _context.Users
                .CountAsync(u => u.IsActive);

            var lockedUsers = await _context.Users
                .CountAsync(u => !u.IsActive);

            var totalDocuments = await _context.Documents
                .CountAsync(d => d.Status != "Deleted");

            var approvedDocuments = await _context.Documents
                .CountAsync(d => d.Status == "Approved");

            var pendingDocuments = await _context.Documents
                .CountAsync(d => d.Status == "Pending");

            var rejectedDocuments = await _context.Documents
                .CountAsync(d => d.Status == "Rejected");

            var totalCourses = await _context.Courses
                .CountAsync(c => c.Status == "Active");

            var totalLessons = await _context.Lessons
                .CountAsync(l => l.Course.Status == "Active");

            var totalDownloads = await _context.Downloads
                .CountAsync();

            var totalEnrollments = await _context.Enrollments
                .CountAsync(e => e.Course.Status == "Active");

            var completedEnrollments = await _context.Enrollments
                .CountAsync(e =>
                    e.Course.Status == "Active" &&
                    e.Progress == 100);

            var totalComments = await _context.Comments
                .CountAsync(c => c.IsVisible == true);

            var totalRatings = await _context.Ratings
                .CountAsync();

            var totalReports = await _context.Reports
                .CountAsync();

            var totalSubjects = await _context.Subjects
                .CountAsync();

            var totalCategories = await _context.Categories
                .CountAsync();

            return Ok(new
            {
                totalUsers,
                totalStudents,
                totalAdmins,
                activeUsers,
                lockedUsers,
                totalDocuments,
                approvedDocuments,
                pendingDocuments,
                rejectedDocuments,
                totalCourses,
                totalLessons,
                totalDownloads,
                totalEnrollments,
                completedEnrollments,
                totalComments,
                totalRatings,
                totalReports,
                totalSubjects,
                totalCategories
            });
        }

        // 2. Thống kê hoạt động theo tháng
        [HttpGet("monthly-statistics")]
        public async Task<IActionResult> GetMonthlyStatistics(
            int? year)
        {
            int selectedYear = year ?? DateTime.Now.Year;

            if (selectedYear < 2000 || selectedYear > 9998)
            {
                return BadRequest(new
                {
                    message = "Năm không hợp lệ"
                });
            }

            var startDate = new DateTime(selectedYear, 1, 1);
            var endDate = startDate.AddYears(1);

            var users = await _context.Users
                .Where(u => u.CreatedAt >= startDate &&
                            u.CreatedAt < endDate)
                .GroupBy(u => u.CreatedAt!.Value.Month)
                .Select(g => new
                {
                    Month = g.Key,
                    Total = g.Count()
                })
                .ToListAsync();

            var documents = await _context.Documents
                .Where(d => d.CreatedAt >= startDate &&
                            d.CreatedAt < endDate)
                .GroupBy(d => d.CreatedAt!.Value.Month)
                .Select(g => new
                {
                    Month = g.Key,
                    Total = g.Count()
                })
                .ToListAsync();

            var downloads = await _context.Downloads
                .Where(d => d.DownloadedAt >= startDate &&
                            d.DownloadedAt < endDate)
                .GroupBy(d => d.DownloadedAt!.Value.Month)
                .Select(g => new
                {
                    Month = g.Key,
                    Total = g.Count()
                })
                .ToListAsync();

            var enrollments = await _context.Enrollments
                .Where(e => e.EnrolledAt >= startDate &&
                            e.EnrolledAt < endDate)
                .GroupBy(e => e.EnrolledAt!.Value.Month)
                .Select(g => new
                {
                    Month = g.Key,
                    Total = g.Count()
                })
                .ToListAsync();

            var result = Enumerable.Range(1, 12)
                .Select(month => new
                {
                    month,
                    monthName = $"Tháng {month}",

                    users = users.FirstOrDefault(
                        x => x.Month == month)?.Total ?? 0,

                    documents = documents.FirstOrDefault(
                        x => x.Month == month)?.Total ?? 0,

                    downloads = downloads.FirstOrDefault(
                        x => x.Month == month)?.Total ?? 0,

                    enrollments = enrollments.FirstOrDefault(
                        x => x.Month == month)?.Total ?? 0
                })
                .ToList();

            return Ok(new
            {
                year = selectedYear,
                statistics = result
            });
        }

        // 3. Thống kê trạng thái tài liệu
        [HttpGet("document-status")]
        public async Task<IActionResult> GetDocumentStatus()
        {
            var result = await _context.Documents
                .GroupBy(d => d.Status)
                .Select(g => new
                {
                    status = g.Key ?? "Unknown",
                    total = g.Count()
                })
                .ToListAsync();

            return Ok(result);
        }

        // 4. Thống kê tài liệu theo môn học
        [HttpGet("documents-by-subject")]
        public async Task<IActionResult> GetDocumentsBySubject()
        {
            var result = await _context.Subjects
                .Select(s => new
                {
                    s.SubjectId,
                    s.SubjectName,

                    totalDocuments = _context.Documents
                        .Count(d =>
                            d.SubjectId == s.SubjectId &&
                            d.Status == "Approved")
                })
                .Where(s => s.totalDocuments > 0)
                .OrderByDescending(s => s.totalDocuments)
                .ToListAsync();

            return Ok(result);
        }

        // 5. Top tài liệu được tải nhiều nhất
        [HttpGet("top-documents")]
        public async Task<IActionResult> GetTopDocuments(
            int top = 5)
        {
            if (top < 1 || top > 100)
                return BadRequest("Top phải từ 1 đến 100");

            var result = await _context.Documents
                .Where(d => d.Status == "Approved")
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    subjectName = d.Subject.SubjectName,
                    totalDownloads = d.Downloads.Count(),
                    d.ViewCount
                })
                .OrderByDescending(d => d.totalDownloads)
                .ThenBy(d => d.DocumentId)
                .Take(top)
                .ToListAsync();

            return Ok(result);
        }

        // 6. Top khóa học có nhiều học viên
        [HttpGet("top-courses")]
        public async Task<IActionResult> GetTopCourses(
            int top = 5)
        {
            if (top < 1 || top > 100)
                return BadRequest("Top phải từ 1 đến 100");

            var result = await _context.Courses
                .Where(c => c.Status == "Active")
                .Select(c => new
                {
                    c.CourseId,
                    c.CourseName,
                    instructorName = c.Instructor.FullName,
                    totalStudents = c.Enrollments.Count(),
                    totalLessons = c.Lessons.Count(),

                    completedStudents = c.Enrollments
                        .Count(e => e.Progress == 100)
                })
                .OrderByDescending(c => c.totalStudents)
                .ThenBy(c => c.CourseId)
                .Take(top)
                .ToListAsync();

            return Ok(result);
        }

        // 7. Người dùng đăng ký gần đây
        [HttpGet("recent-users")]
        public async Task<IActionResult> GetRecentUsers()
        {
            var result = await _context.Users
                .OrderByDescending(u => u.CreatedAt)
                .ThenByDescending(u => u.UserId)
                .Take(10)
                .Select(u => new
                {
                    u.UserId,
                    u.FullName,
                    u.Email,
                    role = u.Role.RoleName,
                    u.IsActive,
                    u.CreatedAt
                })
                .ToListAsync();

            return Ok(result);
        }

        // 8. Tài liệu đang chờ duyệt
        [HttpGet("pending-documents")]
        public async Task<IActionResult> GetPendingDocuments()
        {
            var result = await _context.Documents
                .Where(d => d.Status == "Pending")
                .OrderByDescending(d => d.CreatedAt)
                .ThenByDescending(d => d.DocumentId)
                .Take(10)
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    uploaderName = d.User.FullName,
                    subjectName = d.Subject.SubjectName,
                    d.FileType,
                    d.CreatedAt
                })
                .ToListAsync();

            return Ok(result);
        }
    }
}