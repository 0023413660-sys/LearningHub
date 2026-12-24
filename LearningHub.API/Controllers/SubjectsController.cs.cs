using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using LearningHub.API.Data;
using LearningHub.API.Models;
using LearningHub.API.DTOs;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SubjectsController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public SubjectsController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Lấy danh sách môn học
        [HttpGet]
        public async Task<IActionResult> GetSubjects()
        {
            var subjects = await _context.Subjects
                .AsNoTracking()
                .OrderBy(s => s.SubjectId)
                .Select(s => new
                {
                    s.SubjectId,
                    s.SubjectName,
                    s.Description
                })
                .ToListAsync();

            return Ok(subjects);
        }

        // 2. Lấy môn học theo ID
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetSubject(int id)
        {
            var subject = await _context.Subjects
                .AsNoTracking()
                .Where(s => s.SubjectId == id)
                .Select(s => new
                {
                    s.SubjectId,
                    s.SubjectName,
                    s.Description
                })
                .FirstOrDefaultAsync();

            if (subject == null)
                return NotFound(new
                {
                    message = "Không tìm thấy môn học"
                });

            return Ok(subject);
        }

        // 3. Tìm kiếm môn học
        [HttpGet("search")]
        public async Task<IActionResult> SearchSubjects(
            [FromQuery] string keyword = "")
        {
            var subjects = await _context.Subjects
                .AsNoTracking()
                .Where(s => s.SubjectName.Contains(keyword))
                .Select(s => new
                {
                    s.SubjectId,
                    s.SubjectName,
                    s.Description
                })
                .ToListAsync();

            return Ok(subjects);
        }

        // 4. Thêm môn học
        [HttpPost]
        public async Task<IActionResult> CreateSubject(
            SubjectDto dto)
        {
            var name = dto.SubjectName.Trim();

            if (string.IsNullOrWhiteSpace(name))
                return BadRequest(new
                {
                    message = "Tên môn học không được để trống"
                });

            bool exists = await _context.Subjects
                .AnyAsync(s => s.SubjectName == name);

            if (exists)
                return Conflict(new
                {
                    message = "Môn học đã tồn tại"
                });

            var subject = new Subject
            {
                SubjectName = name,
                Description = dto.Description
            };

            _context.Subjects.Add(subject);
            await _context.SaveChangesAsync();

            return CreatedAtAction(
                nameof(GetSubject),
                new { id = subject.SubjectId },
                new
                {
                    subject.SubjectId,
                    subject.SubjectName,
                    subject.Description
                });
        }

        // 5. Cập nhật môn học
        [HttpPut("{id:int}")]
        public async Task<IActionResult> UpdateSubject(
            int id, SubjectDto dto)
        {
            var subject = await _context.Subjects.FindAsync(id);

            if (subject == null)
                return NotFound(new
                {
                    message = "Không tìm thấy môn học"
                });

            var name = dto.SubjectName.Trim();

            if (string.IsNullOrWhiteSpace(name))
                return BadRequest(new
                {
                    message = "Tên môn học không được để trống"
                });

            bool exists = await _context.Subjects.AnyAsync(s =>
                s.SubjectName == name && s.SubjectId != id);

            if (exists)
                return Conflict(new
                {
                    message = "Tên môn học đã tồn tại"
                });

            subject.SubjectName = name;
            subject.Description = dto.Description;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật môn học thành công"
            });
        }

        // 6. Xóa môn học
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> DeleteSubject(int id)
        {
            var subject = await _context.Subjects.FindAsync(id);

            if (subject == null)
                return NotFound(new
                {
                    message = "Không tìm thấy môn học"
                });

            bool hasDocuments = await _context.Documents
                .AnyAsync(d => d.SubjectId == id);

            bool hasCourses = await _context.Courses
                .AnyAsync(c => c.SubjectId == id);

            if (hasDocuments || hasCourses)
                return Conflict(new
                {
                    message = "Môn học đang có tài liệu hoặc khóa học"
                });

            _context.Subjects.Remove(subject);

            try
            {
                await _context.SaveChangesAsync();
            }
            catch (DbUpdateException)
            {
                return Conflict(new
                {
                    message = "Không thể xóa môn học do ràng buộc dữ liệu"
                });
            }

            return Ok(new
            {
                message = "Xóa môn học thành công"
            });
        }
    }
}