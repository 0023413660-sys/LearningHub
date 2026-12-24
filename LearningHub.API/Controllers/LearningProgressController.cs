using LearningHub.API.Data;
using LearningHub.API.DTOs;
using LearningHub.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Data;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class LearningProgressController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public LearningProgressController(
            LearningHubContext context)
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

        // 1. Cập nhật tiến độ bài giảng
        [Authorize(Roles = "Student")]
        [HttpPost]
        public async Task<IActionResult> UpdateProgress(
            [FromBody] LearningProgressDto dto)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            var lesson = await _context.Lessons
                .FirstOrDefaultAsync(l =>
                    l.LessonId == dto.LessonId &&
                    l.Course.Status == "Active");

            if (lesson == null)
            {
                return NotFound(new
                {
                    message = "Bài giảng không tồn tại"
                });
            }

            var enrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e =>
                    e.UserId == userId &&
                    e.CourseId == lesson.CourseId);

            if (enrollment == null)
            {
                return StatusCode(403, new
                {
                    message = "Bạn chưa đăng ký khóa học này"
                });
            }

            var progress = await _context
                .Set<LearningProgress>()
                .FirstOrDefaultAsync(p =>
                    p.UserId == userId &&
                    p.LessonId == dto.LessonId);

            var now = DateTime.Now;

            if (progress == null)
            {
                progress = new LearningProgress
                {
                    UserId = userId,
                    LessonId = dto.LessonId,
                    IsCompleted = dto.IsCompleted,
                    CompletedAt = dto.IsCompleted
                        ? now : null,
                    LastWatchedAt = now
                };

                _context.Set<LearningProgress>()
                    .Add(progress);
            }
            else
            {
                if (dto.IsCompleted)
                {
                    progress.CompletedAt =
                        progress.CompletedAt ?? now;
                }
                else
                {
                    progress.CompletedAt = null;
                }

                progress.IsCompleted = dto.IsCompleted;
                progress.LastWatchedAt = now;
            }

            await _context.SaveChangesAsync();

            // Tính tổng số bài giảng
            int totalLessons = await _context.Lessons
                .CountAsync(l =>
                    l.CourseId == lesson.CourseId);

            // Tính số bài đã hoàn thành
            int completedLessons = await _context
                .Set<LearningProgress>()
                .CountAsync(p =>
                    p.UserId == userId &&
                    p.Lesson.CourseId == lesson.CourseId &&
                    p.IsCompleted);

            int percentage = totalLessons == 0
                ? 0
                : (int)Math.Round(
                    completedLessons * 100.0 /
                    totalLessons);

            // Cập nhật tiến độ trong Enrollments
            // Lưu tiến độ cũ
            int oldProgress = enrollment.Progress ?? 0;

            // Cập nhật tiến độ mới
            enrollment.Progress = percentage;

            // Thông báo khi chuyển sang hoàn thành 100%
            if (percentage == 100 && oldProgress < 100)
            {
                var courseName = await _context.Courses
                    .Where(c => c.CourseId == lesson.CourseId)
                    .Select(c => c.CourseName)
                    .FirstOrDefaultAsync();

                _context.Notifications.Add(new Notification
                {
                    UserId = userId,
                    Title = "Chúc mừng hoàn thành khóa học",
                    Content = $"Chúc mừng bạn đã hoàn thành 100% khóa học '{courseName}'.",
                    IsRead = false,
                    CreatedAt = DateTime.Now
                });
            }

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Cập nhật tiến độ thành công",
                progress.ProgressId,
                progress.UserId,
                progress.LessonId,
                progress.IsCompleted,
                progress.CompletedAt,
                progress.LastWatchedAt,
                lesson.CourseId,
                totalLessons,
                completedLessons,
                courseProgress = percentage
            });
        }

        // 2. Xem tiến độ toàn bộ khóa học
        [Authorize(Roles = "Student")]
        [HttpGet("course/{courseId:int}")]
        public async Task<IActionResult> GetCourseProgress(
            int courseId)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var course = await _context.Courses
                .FirstOrDefaultAsync(c =>
                    c.CourseId == courseId &&
                    c.Status == "Active");

            if (course == null)
            {
                return NotFound(new
                {
                    message = "Khóa học không tồn tại"
                });
            }

            var enrollment = await _context.Enrollments
                .AnyAsync(e =>
                    e.UserId == userId &&
                    e.CourseId == courseId);

            if (!enrollment)
            {
                return StatusCode(403, new
                {
                    message = "Bạn chưa đăng ký khóa học này"
                });
            }

            var lessons = await _context.Lessons
                .Where(l => l.CourseId == courseId)
                .OrderBy(l => l.SortOrder)
                .ThenBy(l => l.LessonId)
                .Select(l => new
                {
                    l.LessonId,
                    l.Title,
                    l.Duration,
                    l.SortOrder,

                    IsCompleted = l.LearningProgresses
                        .Any(p =>
                            p.UserId == userId &&
                            p.IsCompleted),

                    CompletedAt = l.LearningProgresses
                        .Where(p => p.UserId == userId)
                        .Select(p => p.CompletedAt)
                        .FirstOrDefault(),

                    LastWatchedAt = l.LearningProgresses
                        .Where(p => p.UserId == userId)
                        .Select(p => p.LastWatchedAt)
                        .FirstOrDefault()
                })
                .ToListAsync();

            int totalLessons = lessons.Count;

            int completedLessons = lessons
                .Count(l => l.IsCompleted);

            int percentage = totalLessons == 0
                ? 0
                : (int)Math.Round(
                    completedLessons * 100.0 /
                    totalLessons);

            return Ok(new
            {
                course.CourseId,
                course.CourseName,
                totalLessons,
                completedLessons,
                remainingLessons =
                    totalLessons - completedLessons,
                progress = percentage,
                isCourseCompleted =
                    totalLessons > 0 &&
                    completedLessons == totalLessons,
                lessons
            });
        }

        // 3. Xem tiến độ một bài giảng
        [Authorize(Roles = "Student")]
        [HttpGet("lesson/{lessonId:int}")]
        public async Task<IActionResult> GetLessonProgress(
            int lessonId)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var lesson = await _context.Lessons
                .FirstOrDefaultAsync(l =>
                    l.LessonId == lessonId &&
                    l.Course.Status == "Active");

            if (lesson == null)
            {
                return NotFound(new
                {
                    message = "Bài giảng không tồn tại"
                });
            }

            bool isEnrolled = await _context.Enrollments
                .AnyAsync(e =>
                    e.UserId == userId &&
                    e.CourseId == lesson.CourseId);

            if (!isEnrolled)
            {
                return StatusCode(403, new
                {
                    message = "Bạn chưa đăng ký khóa học này"
                });
            }

            var progress = await _context
                .Set<LearningProgress>()
                .FirstOrDefaultAsync(p =>
                    p.UserId == userId &&
                    p.LessonId == lessonId);

            return Ok(new
            {
                lesson.LessonId,
                lesson.Title,
                lesson.CourseId,
                isCompleted =
                    progress?.IsCompleted ?? false,
                completedAt = progress?.CompletedAt,
                lastWatchedAt = progress?.LastWatchedAt
            });
        }

        // 4. Tiếp tục học bài chưa hoàn thành
        [Authorize(Roles = "Student")]
        [HttpGet("continue/{courseId:int}")]
        public async Task<IActionResult> ContinueLearning(
            int courseId)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            bool courseExists = await _context.Courses
                .AnyAsync(c =>
                    c.CourseId == courseId &&
                    c.Status == "Active");

            if (!courseExists)
            {
                return NotFound(new
                {
                    message = "Khóa học không tồn tại"
                });
            }

            bool isEnrolled = await _context.Enrollments
                .AnyAsync(e =>
                    e.UserId == userId &&
                    e.CourseId == courseId);

            if (!isEnrolled)
            {
                return StatusCode(403, new
                {
                    message = "Bạn chưa đăng ký khóa học này"
                });
            }

            var lesson = await _context.Lessons
                .Where(l =>
                    l.CourseId == courseId &&
                    !l.LearningProgresses.Any(p =>
                        p.UserId == userId &&
                        p.IsCompleted))
                .OrderBy(l => l.SortOrder)
                .ThenBy(l => l.LessonId)
                .Select(l => new
                {
                    l.LessonId,
                    l.CourseId,
                    l.Title,
                    l.VideoUrl,
                    l.Duration,
                    l.SortOrder
                })
                .FirstOrDefaultAsync();

            if (lesson == null)
            {
                bool hasLessons = await _context.Lessons
                    .AnyAsync(l => l.CourseId == courseId);

                return Ok(new
                {
                    message = hasLessons
                        ? "Bạn đã hoàn thành khóa học"
                        : "Khóa học chưa có bài giảng",
                    isCourseCompleted = hasLessons
                });
            }

            return Ok(new
            {
                message = "Tiếp tục học tập",
                isCourseCompleted = false,
                lesson
            });
        }

        // 5. Admin xem tiến độ của sinh viên
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/all")]
        public async Task<IActionResult> GetAllAdmin()
        {
            var progress = await _context.Enrollments
                .OrderByDescending(e => e.EnrolledAt)
                .Select(e => new
                {
                    e.EnrollmentId,
                    e.UserId,
                    StudentName = e.User.FullName,
                    e.CourseId,
                    e.Course.CourseName,
                    TotalLessons = e.Course.Lessons.Count(),

                    CompletedLessons = e.Course.Lessons
                        .Count(l =>
                            l.LearningProgresses.Any(p =>
                                p.UserId == e.UserId &&
                                p.IsCompleted)),

                    Progress = e.Progress ?? 0,
                    e.EnrolledAt
                })
                .ToListAsync();

            return Ok(new
            {
                totalEnrollments = progress.Count,
                progress
            });
        }
    }
}