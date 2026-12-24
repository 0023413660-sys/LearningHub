using LearningHub.API.Data;
using LearningHub.API.DTOs;
using LearningHub.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using System.Security.Claims;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class EnrollmentsController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public EnrollmentsController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Sinh viên đăng ký khóa học
        [Authorize(Roles = "Student")]
        [HttpPost]
        public async Task<IActionResult> Register(
            [FromBody] EnrollmentDto dto)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var userExists = await _context.Users
                .AnyAsync(u => u.UserId == userId);

            if (!userExists)
            {
                return Unauthorized();
            }

            var course = await _context.Courses
                .FirstOrDefaultAsync(c =>
                    c.CourseId == dto.CourseId &&
                    c.Status == "Active");

            if (course == null)
            {
                return NotFound(new
                {
                    message = "Khóa học không tồn tại hoặc đã ngừng hoạt động"
                });
            }

            var exists = await _context.Enrollments
                .AnyAsync(e =>
                    e.UserId == userId &&
                    e.CourseId == dto.CourseId);

            if (exists)
            {
                return Conflict(new
                {
                    message = "Bạn đã đăng ký khóa học này"
                });
            }

            var enrollment = new Enrollment
            {
                UserId = userId,
                CourseId = dto.CourseId,
                EnrolledAt = DateTime.Now,
                Progress = 0
            };

            _context.Enrollments.Add(enrollment);

            try
            {
                _context.Notifications.Add(new Notification
                {
                    UserId = enrollment.UserId,
                    Title = "Đăng ký khóa học thành công",
                    Content = $"Bạn đã đăng ký thành công khóa học '{course.CourseName}'. Chúc bạn học tập hiệu quả!",
                    IsRead = false,
                    CreatedAt = DateTime.Now
                });
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException ex)
                when (ex.InnerException is SqlException sqlEx &&
                      (sqlEx.Number == 2601 ||
                       sqlEx.Number == 2627))
            {
                return Conflict(new
                {
                    message = "Bạn đã đăng ký khóa học này"
                });
            }

            return StatusCode(201, new
            {
                message = "Đăng ký khóa học thành công",
                enrollment.EnrollmentId,
                enrollment.UserId,
                enrollment.CourseId,
                course.CourseName,
                enrollment.EnrolledAt,
                enrollment.Progress
            });
        }

        // 2. Sinh viên hủy đăng ký khóa học
        [Authorize(Roles = "Student")]
        [HttpDelete("{courseId:int}")]
        public async Task<IActionResult> Cancel(int courseId)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var enrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e =>
                    e.UserId == userId &&
                    e.CourseId == courseId);

            if (enrollment == null)
            {
                return NotFound(new
                {
                    message = "Bạn chưa đăng ký khóa học này"
                });
            }

            _context.Enrollments.Remove(enrollment);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Hủy đăng ký khóa học thành công",
                courseId
            });
        }

        // 3. Xem danh sách khóa học của tôi
        [Authorize(Roles = "Student")]
        [HttpGet("my-courses")]
        public async Task<IActionResult> GetMyCourses()
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var courses = await _context.Enrollments
                .Where(e =>
                    e.UserId == userId &&
                    e.Course.Status == "Active")
                .OrderByDescending(e => e.EnrolledAt)
                .Select(e => new
                {
                    e.EnrollmentId,
                    e.CourseId,
                    e.Course.CourseName,
                    e.Course.Description,
                    e.Course.Thumbnail,
                    e.Course.SubjectId,
                    e.Course.Subject.SubjectName,
                    InstructorName =
                        e.Course.Instructor.FullName,
                    TotalLessons =
                        e.Course.Lessons.Count(),
                    Progress = e.Progress ?? 0,
                    e.EnrolledAt
                })
                .ToListAsync();

            return Ok(new
            {
                totalCourses = courses.Count,
                courses
            });
        }

        // 4. Kiểm tra đã đăng ký khóa học chưa
        [Authorize(Roles = "Student")]
        [HttpGet("check/{courseId:int}")]
        public async Task<IActionResult> Check(int courseId)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var enrollment = await _context.Enrollments
                .FirstOrDefaultAsync(e =>
                    e.UserId == userId &&
                    e.CourseId == courseId);

            return Ok(new
            {
                courseId,
                isEnrolled = enrollment != null,
                progress = enrollment?.Progress ?? 0
            });
        }

        // 5. Admin xem toàn bộ lượt đăng ký
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/all")]
        public async Task<IActionResult> GetAllAdmin()
        {
            var enrollments = await _context.Enrollments
                .OrderByDescending(e => e.EnrolledAt)
                .Select(e => new
                {
                    e.EnrollmentId,
                    e.UserId,
                    StudentName = e.User.FullName,
                    e.CourseId,
                    e.Course.CourseName,
                    CourseStatus = e.Course.Status,
                    Progress = e.Progress ?? 0,
                    e.EnrolledAt
                })
                .ToListAsync();

            return Ok(new
            {
                totalEnrollments = enrollments.Count,
                enrollments
            });
        }

        // 6. Admin xem sinh viên của một khóa học
        [Authorize(Roles = "Admin")]
        [HttpGet("course/{courseId:int}")]
        public async Task<IActionResult> GetByCourse(
            int courseId)
        {
            var course = await _context.Courses
                .FirstOrDefaultAsync(c =>
                    c.CourseId == courseId);

            if (course == null)
            {
                return NotFound(new
                {
                    message = "Khóa học không tồn tại"
                });
            }

            var students = await _context.Enrollments
                .Where(e => e.CourseId == courseId)
                .OrderByDescending(e => e.EnrolledAt)
                .Select(e => new
                {
                    e.EnrollmentId,
                    e.UserId,
                    StudentName = e.User.FullName,
                    Progress = e.Progress ?? 0,
                    e.EnrolledAt
                })
                .ToListAsync();

            return Ok(new
            {
                course.CourseId,
                course.CourseName,
                totalStudents = students.Count,
                students
            });
        }
    }
}