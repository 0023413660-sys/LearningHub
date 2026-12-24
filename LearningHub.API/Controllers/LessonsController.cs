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
    public class LessonsController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public LessonsController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Xem danh sách bài giảng theo khóa học
        [HttpGet("course/{courseId:int}")]
        public async Task<IActionResult> GetByCourse(int courseId)
        {
            var course = await _context.Courses
                .FirstOrDefaultAsync(c =>
                    c.CourseId == courseId &&
                    c.Status == "Active");

            if (course == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy khóa học"
                });
            }

            var lessons = await _context.Lessons
                .Where(l => l.CourseId == courseId)
                .OrderBy(l => l.SortOrder)
                .ThenBy(l => l.LessonId)
                .Select(l => new
                {
                    l.LessonId,
                    l.CourseId,
                    l.Title,
                    l.Duration,
                    l.SortOrder,
                    l.CreatedAt
                })
                .ToListAsync();

            return Ok(new
            {
                course.CourseId,
                course.CourseName,
                TotalLessons = lessons.Count,
                TotalDuration = lessons.Sum(l => l.Duration ?? 0),
                Lessons = lessons
            });
        }

        // 2. Xem chi tiết bài giảng
        [Authorize]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var lesson = await _context.Lessons
                .Where(l =>
                    l.LessonId == id &&
                    l.Course.Status == "Active")
                .Select(l => new
                {
                    l.LessonId,
                    l.CourseId,
                    l.Course.CourseName,
                    l.Title,
                    l.Content,
                    l.VideoUrl,
                    l.AttachmentUrl,
                    l.Duration,
                    l.SortOrder,
                    l.CreatedAt
                })
                .FirstOrDefaultAsync();

            if (lesson == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy bài giảng"
                });
            }

            return Ok(lesson);
        }

        // 3. Admin thêm bài giảng
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] LessonDto dto)
        {
            var courseExists = await _context.Courses
                .AnyAsync(c =>
                    c.CourseId == dto.CourseId &&
                    c.Status == "Active");

            if (!courseExists)
            {
                return NotFound(new
                {
                    message = "Khóa học không tồn tại"
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Title))
            {
                return BadRequest(new
                {
                    message = "Tiêu đề không được để trống"
                });
            }

            var title = dto.Title.Trim();

            var titleExists = await _context.Lessons
                .AnyAsync(l =>
                    l.CourseId == dto.CourseId &&
                    l.Title == title);

            if (titleExists)
            {
                return Conflict(new
                {
                    message = "Bài giảng đã tồn tại"
                });
            }

            var orderExists = await _context.Lessons
                .AnyAsync(l =>
                    l.CourseId == dto.CourseId &&
                    l.SortOrder == dto.SortOrder);

            if (orderExists)
            {
                return Conflict(new
                {
                    message = "Thứ tự bài giảng đã tồn tại"
                });
            }

            var lesson = new Lesson
            {
                CourseId = dto.CourseId,
                Title = title,
                Content = dto.Content,
                VideoUrl = dto.VideoUrl,
                AttachmentUrl = dto.AttachmentUrl,
                Duration = dto.Duration,
                SortOrder = dto.SortOrder,
                CreatedAt = DateTime.Now
            };

            _context.Lessons.Add(lesson);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = lesson.LessonId },
                new
                {
                    message = "Thêm bài giảng thành công",
                    lesson.LessonId,
                    lesson.CourseId,
                    lesson.Title,
                    lesson.Content,
                    lesson.VideoUrl,
                    lesson.AttachmentUrl,
                    lesson.Duration,
                    lesson.SortOrder,
                    lesson.CreatedAt
                });
        }

        // 4. Admin cập nhật bài giảng
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id, [FromBody] LessonDto dto)
        {
            var lesson = await _context.Lessons
                .FirstOrDefaultAsync(l => l.LessonId == id);

            if (lesson == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy bài giảng"
                });
            }

            if (lesson.CourseId != dto.CourseId)
            {
                return BadRequest(new
                {
                    message = "Không được chuyển bài giảng sang khóa học khác"
                });
            }

            var courseExists = await _context.Courses
                .AnyAsync(c =>
                    c.CourseId == dto.CourseId &&
                    c.Status == "Active");

            if (!courseExists)
            {
                return NotFound(new
                {
                    message = "Khóa học không tồn tại"
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Title))
            {
                return BadRequest(new
                {
                    message = "Tiêu đề không được để trống"
                });
            }

            var title = dto.Title.Trim();

            var titleExists = await _context.Lessons
                .AnyAsync(l =>
                    l.LessonId != id &&
                    l.CourseId == dto.CourseId &&
                    l.Title == title);

            if (titleExists)
            {
                return Conflict(new
                {
                    message = "Tiêu đề bài giảng đã tồn tại"
                });
            }

            var orderExists = await _context.Lessons
                .AnyAsync(l =>
                    l.LessonId != id &&
                    l.CourseId == dto.CourseId &&
                    l.SortOrder == dto.SortOrder);

            if (orderExists)
            {
                return Conflict(new
                {
                    message = "Thứ tự bài giảng đã tồn tại"
                });
            }

            lesson.Title = title;
            lesson.Content = dto.Content;
            lesson.VideoUrl = dto.VideoUrl;
            lesson.AttachmentUrl = dto.AttachmentUrl;
            lesson.Duration = dto.Duration;
            lesson.SortOrder = dto.SortOrder;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật bài giảng thành công",
                lesson.LessonId,
                lesson.CourseId,
                lesson.Title,
                lesson.Content,
                lesson.VideoUrl,
                lesson.AttachmentUrl,
                lesson.Duration,
                lesson.SortOrder
            });
        }

        // 5. Admin xóa bài giảng
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var lesson = await _context.Lessons
                .FirstOrDefaultAsync(l => l.LessonId == id);

            if (lesson == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy bài giảng"
                });
            }

            var hasProgress = await _context.Lessons
                .AnyAsync(l =>
                    l.LessonId == id &&
                    l.LearningProgresses.Any());

            if (hasProgress)
            {
                return Conflict(new
                {
                    message = "Không thể xóa bài giảng đã có tiến độ học tập"
                });
            }

            _context.Lessons.Remove(lesson);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Xóa bài giảng thành công",
                lessonId = id
            });
        }

        // 6. Admin xem tất cả bài giảng
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/all")]
        public async Task<IActionResult> GetAllAdmin()
        {
            var lessons = await _context.Lessons
                .OrderBy(l => l.CourseId)
                .ThenBy(l => l.SortOrder)
                .Select(l => new
                {
                    l.LessonId,
                    l.CourseId,
                    l.Course.CourseName,
                    CourseStatus = l.Course.Status,
                    l.Title,
                    l.Content,
                    l.VideoUrl,
                    l.AttachmentUrl,
                    l.Duration,
                    l.SortOrder,
                    l.CreatedAt
                })
                .ToListAsync();

            return Ok(lessons);
        }
    }
}