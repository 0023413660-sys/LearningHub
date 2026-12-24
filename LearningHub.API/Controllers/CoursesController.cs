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
    public class CoursesController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public CoursesController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Xem danh sách khóa học
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var courses = await _context.Courses
                .Where(c => c.Status == "Active")
                .OrderByDescending(c => c.CreatedAt)
                .Select(c => new
                {
                    c.CourseId,
                    c.CourseName,
                    c.Description,
                    c.Thumbnail,
                    c.SubjectId,
                    c.Subject.SubjectName,
                    c.InstructorId,
                    InstructorName = c.Instructor.FullName,
                    TotalLessons = c.Lessons.Count(),
                    TotalStudents = c.Enrollments.Count(),
                    c.Status,
                    c.CreatedAt
                })
                .ToListAsync();

            return Ok(courses);
        }

        // 2. Xem chi tiết khóa học
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var course = await _context.Courses
                .Where(c =>
                    c.CourseId == id &&
                    c.Status == "Active")
                .Select(c => new
                {
                    c.CourseId,
                    c.CourseName,
                    c.Description,
                    c.Thumbnail,
                    c.SubjectId,
                    c.Subject.SubjectName,
                    c.InstructorId,
                    InstructorName = c.Instructor.FullName,
                    TotalLessons = c.Lessons.Count(),
                    TotalStudents = c.Enrollments.Count(),
                    c.Status,
                    c.CreatedAt
                })
                .FirstOrDefaultAsync();

            if (course == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy khóa học"
                });
            }

            return Ok(course);
        }

        // 3. Tìm kiếm khóa học
        [HttpGet("search")]
        public async Task<IActionResult> Search(
            [FromQuery] string keyword)
        {
            if (string.IsNullOrWhiteSpace(keyword))
            {
                return BadRequest(new
                {
                    message = "Vui lòng nhập từ khóa tìm kiếm"
                });
            }

            keyword = keyword.Trim();

            var courses = await _context.Courses
                .Where(c =>
                    c.Status == "Active" &&
                    (c.CourseName.Contains(keyword) ||
                    (c.Description != null &&
                     c.Description.Contains(keyword))))
                .Select(c => new
                {
                    c.CourseId,
                    c.CourseName,
                    c.Description,
                    c.Thumbnail,
                    c.SubjectId,
                    c.Subject.SubjectName,
                    InstructorName = c.Instructor.FullName,
                    TotalLessons = c.Lessons.Count(),
                    c.Status
                })
                .ToListAsync();

            return Ok(courses);
        }

        // 4. Lọc khóa học theo môn học
        [HttpGet("subject/{subjectId:int}")]
        public async Task<IActionResult> GetBySubject(
            int subjectId)
        {
            var subjectExists = await _context.Subjects
                .AnyAsync(s => s.SubjectId == subjectId);

            if (!subjectExists)
            {
                return NotFound(new
                {
                    message = "Môn học không tồn tại"
                });
            }

            var courses = await _context.Courses
                .Where(c =>
                    c.SubjectId == subjectId &&
                    c.Status == "Active")
                .Select(c => new
                {
                    c.CourseId,
                    c.CourseName,
                    c.Description,
                    c.Thumbnail,
                    c.SubjectId,
                    c.Subject.SubjectName,
                    InstructorName = c.Instructor.FullName,
                    TotalLessons = c.Lessons.Count(),
                    c.Status
                })
                .ToListAsync();

            return Ok(courses);
        }

        // 5. Admin thêm khóa học
        [Authorize(Roles = "Admin")]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] CourseDto dto)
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

            if (string.IsNullOrWhiteSpace(dto.CourseName))
            {
                return BadRequest(new
                {
                    message = "Tên khóa học không được để trống"
                });
            }

            if (!await _context.Subjects
                .AnyAsync(s => s.SubjectId == dto.SubjectId))
            {
                return NotFound(new
                {
                    message = "Môn học không tồn tại"
                });
            }

            var courseName = dto.CourseName.Trim();

            var exists = await _context.Courses
                .AnyAsync(c =>
                    c.CourseName == courseName &&
                    c.SubjectId == dto.SubjectId &&
                    c.Status != "Deleted");

            if (exists)
            {
                return Conflict(new
                {
                    message = "Khóa học đã tồn tại"
                });
            }

            var course = new Course
            {
                CourseName = courseName,
                Description = dto.Description,
                Thumbnail = dto.Thumbnail,
                SubjectId = dto.SubjectId,
                InstructorId = userId,
                Status = "Active",
                CreatedAt = DateTime.Now
            };

            _context.Courses.Add(course);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetById),
                new { id = course.CourseId },
                new
                {
                    message = "Thêm khóa học thành công",
                    course.CourseId,
                    course.CourseName,
                    course.Description,
                    course.Thumbnail,
                    course.SubjectId,
                    course.InstructorId,
                    course.Status,
                    course.CreatedAt
                });
        }

        // 6. Admin cập nhật khóa học
        [Authorize(Roles = "Admin")]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(
            int id, [FromBody] CourseDto dto)
        {
            var course = await _context.Courses
                .FirstOrDefaultAsync(c =>
                    c.CourseId == id &&
                    c.Status != "Deleted");

            if (course == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy khóa học"
                });
            }

            if (string.IsNullOrWhiteSpace(dto.CourseName))
            {
                return BadRequest(new
                {
                    message = "Tên khóa học không được để trống"
                });
            }

            if (!await _context.Subjects
                .AnyAsync(s => s.SubjectId == dto.SubjectId))
            {
                return NotFound(new
                {
                    message = "Môn học không tồn tại"
                });
            }

            var courseName = dto.CourseName.Trim();

            var exists = await _context.Courses
                .AnyAsync(c =>
                    c.CourseId != id &&
                    c.CourseName == courseName &&
                    c.SubjectId == dto.SubjectId &&
                    c.Status != "Deleted");

            if (exists)
            {
                return Conflict(new
                {
                    message = "Tên khóa học đã tồn tại"
                });
            }

            course.CourseName = courseName;
            course.Description = dto.Description;
            course.Thumbnail = dto.Thumbnail;
            course.SubjectId = dto.SubjectId;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật khóa học thành công",
                course.CourseId,
                course.CourseName,
                course.Description,
                course.Thumbnail,
                course.SubjectId,
                course.Status
            });
        }

        // 7. Admin xóa khóa học
        [Authorize(Roles = "Admin")]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            var course = await _context.Courses
                .FirstOrDefaultAsync(c =>
                    c.CourseId == id &&
                    c.Status != "Deleted");

            if (course == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy khóa học"
                });
            }

            // Xóa mềm để giữ dữ liệu liên quan
            course.Status = "Deleted";

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Xóa khóa học thành công",
                course.CourseId,
                course.Status
            });
        }

        // 8. Admin xem tất cả khóa học
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/all")]
        public async Task<IActionResult> GetAllAdmin()
        {
            var courses = await _context.Courses
                .OrderByDescending(c => c.CreatedAt)
                .Select(c => new
                {
                    c.CourseId,
                    c.CourseName,
                    c.Description,
                    c.Thumbnail,
                    c.SubjectId,
                    c.Subject.SubjectName,
                    c.InstructorId,
                    InstructorName = c.Instructor.FullName,
                    TotalLessons = c.Lessons.Count(),
                    TotalStudents = c.Enrollments.Count(),
                    c.Status,
                    c.CreatedAt
                })
                .ToListAsync();

            return Ok(courses);
        }
    }
}