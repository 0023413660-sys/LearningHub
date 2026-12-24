using LearningHub.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [AllowAnonymous]
    public class SearchController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public SearchController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Tìm kiếm tổng hợp
        [HttpGet]
        public async Task<IActionResult> Search(
            string? keyword,
            string type = "all",
            int? subjectId = null,
            int? categoryId = null,
            int limit = 20)
        {
            if (string.IsNullOrWhiteSpace(keyword))
            {
                return BadRequest(new
                {
                    message = "Vui lòng nhập từ khóa tìm kiếm"
                });
            }

            keyword = keyword.Trim();
            type = type.Trim().ToLowerInvariant();

            if (keyword.Length > 200)
            {
                return BadRequest(new
                {
                    message = "Từ khóa không được vượt quá 200 ký tự"
                });
            }

            if (limit < 1 || limit > 100)
            {
                return BadRequest(new
                {
                    message = "Limit phải từ 1 đến 100"
                });
            }

            if (type != "all" &&
                type != "document" &&
                type != "course" &&
                type != "subject")
            {
                return BadRequest(new
                {
                    message = "Loại tìm kiếm không hợp lệ"
                });
            }

            object documents = Array.Empty<object>();
            object courses = Array.Empty<object>();
            object subjects = Array.Empty<object>();

            int totalDocuments = 0;
            int totalCourses = 0;
            int totalSubjects = 0;

            // Tìm kiếm tài liệu
            if (type == "all" || type == "document")
            {
                var query = _context.Documents
                    .AsNoTracking()
                    .Where(d =>
                        d.Status == "Approved" &&
                        (
                            d.Title.Contains(keyword) ||
                            (d.Description != null &&
                             d.Description.Contains(keyword)) ||
                            d.Subject.SubjectName.Contains(keyword)
                        ));

                if (subjectId.HasValue)
                {
                    query = query.Where(d =>
                        d.SubjectId == subjectId.Value);
                }

                if (categoryId.HasValue)
                {
                    query = query.Where(d =>
                        d.CategoryId == categoryId.Value);
                }

                totalDocuments = await query.CountAsync();

                documents = await query
                    .OrderByDescending(d =>
                        d.Title.Contains(keyword))
                    .ThenByDescending(d => d.DownloadCount)
                    .ThenByDescending(d => d.CreatedAt)
                    .ThenBy(d => d.DocumentId)
                    .Take(limit)
                    .Select(d => new
                    {
                        d.DocumentId,
                        d.Title,
                        d.Description,
                        d.FileType,
                        d.FileSize,
                        d.SubjectId,
                        SubjectName = d.Subject.SubjectName,
                        d.CategoryId,
                        CategoryName = d.Category.CategoryName,
                        UploaderName = d.User.FullName,
                        d.DownloadCount,
                        d.ViewCount,
                        d.CreatedAt
                    })
                    .ToListAsync();
            }

            // Tìm kiếm khóa học
            if (type == "all" || type == "course")
            {
                var query = _context.Courses
                    .AsNoTracking()
                    .Where(c =>
                        c.Status == "Active" &&
                        (
                            c.CourseName.Contains(keyword) ||
                            (c.Description != null &&
                             c.Description.Contains(keyword)) ||
                            c.Subject.SubjectName.Contains(keyword)
                        ));

                if (subjectId.HasValue)
                {
                    query = query.Where(c =>
                        c.SubjectId == subjectId.Value);
                }

                totalCourses = await query.CountAsync();

                courses = await query
                    .OrderByDescending(c =>
                        c.CourseName.Contains(keyword))
                    .ThenByDescending(c => c.Enrollments.Count())
                    .ThenBy(c => c.CourseId)
                    .Take(limit)
                    .Select(c => new
                    {
                        c.CourseId,
                        c.CourseName,
                        c.Description,
                        c.Thumbnail,
                        c.SubjectId,
                        SubjectName = c.Subject.SubjectName,
                        InstructorName = c.Instructor.FullName,
                        TotalLessons = c.Lessons.Count(),
                        TotalStudents = c.Enrollments.Count(),
                        c.CreatedAt
                    })
                    .ToListAsync();
            }

            // Tìm kiếm môn học
            if (type == "all" || type == "subject")
            {
                var query = _context.Subjects
                    .AsNoTracking()
                    .Where(s =>
                        s.SubjectName.Contains(keyword) ||
                        (s.Description != null &&
                         s.Description.Contains(keyword)));

                if (subjectId.HasValue)
                {
                    query = query.Where(s =>
                        s.SubjectId == subjectId.Value);
                }

                totalSubjects = await query.CountAsync();

                subjects = await query
                    .OrderBy(s => s.SubjectName)
                    .ThenBy(s => s.SubjectId)
                    .Take(limit)
                    .Select(s => new
                    {
                        s.SubjectId,
                        s.SubjectName,
                        s.Description
                    })
                    .ToListAsync();
            }

            return Ok(new
            {
                keyword,
                type,
                totalResults =
                    totalDocuments +
                    totalCourses +
                    totalSubjects,

                totalDocuments,
                totalCourses,
                totalSubjects,
                documents,
                courses,
                subjects
            });
        }

        // 2. Gợi ý khi nhập từ khóa
        [HttpGet("suggestions")]
        public async Task<IActionResult> GetSuggestions(
            string? keyword)
        {
            if (string.IsNullOrWhiteSpace(keyword))
            {
                return Ok(Array.Empty<string>());
            }

            keyword = keyword.Trim();

            if (keyword.Length > 200)
                return BadRequest("Từ khóa quá dài");

            var documents = await _context.Documents
                .Where(d =>
                    d.Status == "Approved" &&
                    d.Title.Contains(keyword))
                .OrderByDescending(d => d.DownloadCount)
                .Select(d => d.Title)
                .Take(5)
                .ToListAsync();

            var courses = await _context.Courses
                .Where(c =>
                    c.Status == "Active" &&
                    c.CourseName.Contains(keyword))
                .OrderByDescending(c => c.Enrollments.Count())
                .Select(c => c.CourseName)
                .Take(5)
                .ToListAsync();

            var subjects = await _context.Subjects
                .Where(s =>
                    s.SubjectName.Contains(keyword))
                .OrderBy(s => s.SubjectName)
                .Select(s => s.SubjectName)
                .Take(5)
                .ToListAsync();

            var suggestions = documents
                .Concat(courses)
                .Concat(subjects)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Take(10)
                .ToList();

            return Ok(suggestions);
        }

        // 3. Nội dung phổ biến
        [HttpGet("popular")]
        public async Task<IActionResult> GetPopular()
        {
            var documents = await _context.Documents
                .Where(d => d.Status == "Approved")
                .OrderByDescending(d => d.DownloadCount)
                .ThenByDescending(d => d.ViewCount)
                .ThenBy(d => d.DocumentId)
                .Take(5)
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    d.DownloadCount,
                    d.ViewCount
                })
                .ToListAsync();

            var courses = await _context.Courses
                .Where(c => c.Status == "Active")
                .OrderByDescending(c => c.Enrollments.Count())
                .ThenBy(c => c.CourseId)
                .Take(5)
                .Select(c => new
                {
                    c.CourseId,
                    c.CourseName,
                    c.Thumbnail,
                    TotalStudents = c.Enrollments.Count()
                })
                .ToListAsync();

            return Ok(new
            {
                popularDocuments = documents,
                popularCourses = courses
            });
        }
    }
}