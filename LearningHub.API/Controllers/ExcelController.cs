
using ClosedXML.Excel;
using LearningHub.API.Data;
using LearningHub.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LearningHub.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin")]
    public class ExcelController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public ExcelController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Tạo tiêu đề Excel
        private void CreateHeader(
            IXLWorksheet sheet,
            params string[] headers)
        {
            for (int i = 0; i < headers.Length; i++)
            {
                sheet.Cell(1, i + 1).Value = headers[i];
            }

            var range = sheet.Range(1, 1, 1, headers.Length);

            range.Style.Font.Bold = true;
            range.Style.Font.FontColor = XLColor.White;
            range.Style.Fill.BackgroundColor = XLColor.DarkBlue;
            range.Style.Alignment.Horizontal =
                XLAlignmentHorizontalValues.Center;

            sheet.SheetView.FreezeRows(1);
        }

        // 2. Xuất file Excel
        private IActionResult ExportFile(
            XLWorkbook workbook,
            string fileName)
        {
            using var stream = new MemoryStream();

            workbook.SaveAs(stream);

            return File(
                stream.ToArray(),
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                fileName
            );
        }

        // 3. Xuất danh sách người dùng
        [HttpGet("export-users")]
        public async Task<IActionResult> ExportUsers()
        {
            var users = await _context.Users
                .AsNoTracking()
                .Include(u => u.Role)
                .OrderBy(u => u.UserId)
                .ToListAsync();

            using var workbook = new XLWorkbook();
            var sheet = workbook.Worksheets.Add("Nguoi dung");

            CreateHeader(
                sheet,
                "Mã người dùng",
                "Họ tên",
                "Email",
                "Quyền",
                "Trạng thái",
                "Ngày tạo"
            );

            int row = 2;

            foreach (var user in users)
            {
                sheet.Cell(row, 1).Value = user.UserId;
                sheet.Cell(row, 2).Value = user.FullName;
                sheet.Cell(row, 3).Value = user.Email;
                sheet.Cell(row, 4).Value =
                    user.Role?.RoleName ?? "";

                sheet.Cell(row, 5).Value =
                    user.IsActive ? "Hoạt động" : "Bị khóa";

                sheet.Cell(row, 6).Value =
                    user.CreatedAt?.ToString("dd/MM/yyyy HH:mm") ?? "";

                row++;
            }

            sheet.Columns().AdjustToContents();

            return ExportFile(
                workbook,
                "LearningHub_NguoiDung.xlsx"
            );
        }

        // 4. Xuất danh sách tài liệu
        [HttpGet("export-documents")]
        public async Task<IActionResult> ExportDocuments()
        {
            var documents = await _context.Documents
                .AsNoTracking()
                .Include(d => d.Subject)
                .Include(d => d.User)
                .Where(d => d.Status != "Deleted")
                .OrderBy(d => d.DocumentId)
                .ToListAsync();

            using var workbook = new XLWorkbook();
            var sheet = workbook.Worksheets.Add("Tai lieu");

            CreateHeader(
                sheet,
                "Mã tài liệu",
                "Tên tài liệu",
                "Môn học",
                "Người đăng",
                "Định dạng",
                "Lượt tải",
                "Lượt xem",
                "Trạng thái",
                "Ngày tạo"
            );

            int row = 2;

            foreach (var d in documents)
            {
                sheet.Cell(row, 1).Value = d.DocumentId;
                sheet.Cell(row, 2).Value = d.Title;
                sheet.Cell(row, 3).Value =
                    d.Subject?.SubjectName ?? "";

                sheet.Cell(row, 4).Value =
                    d.User?.FullName ?? "";

                sheet.Cell(row, 5).Value = d.FileType ?? "";
                sheet.Cell(row, 6).Value = d.DownloadCount ?? 0;
                sheet.Cell(row, 7).Value = d.ViewCount ?? 0;
                sheet.Cell(row, 8).Value = d.Status ?? "";

                sheet.Cell(row, 9).Value =
                    d.CreatedAt?.ToString("dd/MM/yyyy HH:mm") ?? "";

                row++;
            }

            sheet.Columns().AdjustToContents();

            return ExportFile(
                workbook,
                "LearningHub_TaiLieu.xlsx"
            );
        }

        // 5. Xuất danh sách khóa học
        [HttpGet("export-courses")]
        public async Task<IActionResult> ExportCourses()
        {
            var courses = await _context.Courses
                .AsNoTracking()
                .Where(c => c.Status == "Active")
                .Select(c => new
                {
                    c.CourseId,
                    c.CourseName,
                    SubjectName = c.Subject.SubjectName,
                    InstructorName = c.Instructor.FullName,
                    TotalLessons = c.Lessons.Count(),
                    TotalStudents = c.Enrollments.Count(),
                    CompletedStudents = c.Enrollments
                        .Count(e => e.Progress == 100),
                    c.CreatedAt
                })
                .ToListAsync();

            using var workbook = new XLWorkbook();
            var sheet = workbook.Worksheets.Add("Khoa hoc");

            CreateHeader(
                sheet,
                "Mã khóa học",
                "Tên khóa học",
                "Môn học",
                "Giảng viên",
                "Số bài giảng",
                "Số học viên",
                "Đã hoàn thành",
                "Ngày tạo"
            );

            int row = 2;

            foreach (var c in courses)
            {
                sheet.Cell(row, 1).Value = c.CourseId;
                sheet.Cell(row, 2).Value = c.CourseName;
                sheet.Cell(row, 3).Value = c.SubjectName;
                sheet.Cell(row, 4).Value = c.InstructorName;
                sheet.Cell(row, 5).Value = c.TotalLessons;
                sheet.Cell(row, 6).Value = c.TotalStudents;
                sheet.Cell(row, 7).Value = c.CompletedStudents;

                sheet.Cell(row, 8).Value =
                    c.CreatedAt?.ToString("dd/MM/yyyy HH:mm") ?? "";

                row++;
            }

            sheet.Columns().AdjustToContents();

            return ExportFile(
                workbook,
                "LearningHub_KhoaHoc.xlsx"
            );
        }

        // 6. Xuất lịch sử tải tài liệu
        [HttpGet("export-downloads")]
        public async Task<IActionResult> ExportDownloads()
        {
            var downloads = await _context.Downloads
                .AsNoTracking()
                .Include(d => d.User)
                .Include(d => d.Document)
                .OrderByDescending(d => d.DownloadedAt)
                .ToListAsync();

            using var workbook = new XLWorkbook();
            var sheet = workbook.Worksheets.Add("Luot tai");

            CreateHeader(
                sheet,
                "Mã lượt tải",
                "Người dùng",
                "Email",
                "Tên tài liệu",
                "Thời gian tải"
            );

            int row = 2;

            foreach (var d in downloads)
            {
                sheet.Cell(row, 1).Value = d.DownloadId;
                sheet.Cell(row, 2).Value =
                    d.User?.FullName ?? "";

                sheet.Cell(row, 3).Value =
                    d.User?.Email ?? "";

                sheet.Cell(row, 4).Value =
                    d.Document?.Title ?? "";

                sheet.Cell(row, 5).Value =
                    d.DownloadedAt?.ToString("dd/MM/yyyy HH:mm:ss") ?? "";

                row++;
            }

            sheet.Columns().AdjustToContents();

            return ExportFile(
                workbook,
                "LearningHub_LichSuTai.xlsx"
            );
        }

        // 7. Xuất danh sách môn học
        [HttpGet("export-subjects")]
        public async Task<IActionResult> ExportSubjects()
        {
            var subjects = await _context.Subjects
                .AsNoTracking()
                .OrderBy(s => s.SubjectId)
                .ToListAsync();

            using var workbook = new XLWorkbook();
            var sheet = workbook.Worksheets.Add("Mon hoc");

            CreateHeader(
                sheet,
                "Mã môn học",
                "Tên môn học",
                "Mô tả"
            );

            int row = 2;

            foreach (var s in subjects)
            {
                sheet.Cell(row, 1).Value = s.SubjectId;
                sheet.Cell(row, 2).Value = s.SubjectName;
                sheet.Cell(row, 3).Value = s.Description ?? "";

                row++;
            }

            sheet.Columns().AdjustToContents();

            return ExportFile(
                workbook,
                "LearningHub_MonHoc.xlsx"
            );
        }

        // 8. Tải file Excel mẫu môn học
        [HttpGet("subject-template")]
        public IActionResult DownloadSubjectTemplate()
        {
            using var workbook = new XLWorkbook();
            var sheet = workbook.Worksheets.Add("Mon hoc");

            CreateHeader(
                sheet,
                "Tên môn học",
                "Mô tả"
            );

            sheet.Cell(2, 1).Value = "Lập trình Kotlin";
            sheet.Cell(2, 2).Value =
                "Lập trình ứng dụng bằng Kotlin";

            sheet.Cell(3, 1).Value = "Điện toán đám mây";
            sheet.Cell(3, 2).Value =
                "Kiến thức về Cloud Computing";

            sheet.Columns().AdjustToContents();

            return ExportFile(
                workbook,
                "Mau_NhapMonHoc.xlsx"
            );
        }

        // 9. Nhập danh sách môn học từ Excel
        [HttpPost("import-subjects")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(6 * 1024 * 1024)]
        public async Task<IActionResult> ImportSubjects(
            IFormFile file)
        {
            // Kiểm tra file
            if (file == null || file.Length == 0)
            {
                return BadRequest(new
                {
                    message = "Vui lòng chọn file Excel"
                });
            }

            // Kiểm tra dung lượng
            if (file.Length > 5 * 1024 * 1024)
            {
                return BadRequest(new
                {
                    message = "File không được vượt quá 5 MB"
                });
            }

            // Kiểm tra định dạng
            if (!Path.GetExtension(file.FileName)
                .Equals(".xlsx", StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new
                {
                    message = "Chỉ hỗ trợ file .xlsx"
                });
            }

            // Đọc file Excel
            XLWorkbook workbook;

            try
            {
                using var stream = file.OpenReadStream();
                workbook = new XLWorkbook(stream);
            }
            catch
            {
                return BadRequest(new
                {
                    message = "File Excel không hợp lệ"
                });
            }

            using (workbook)
            {
                var sheet = workbook.Worksheets.FirstOrDefault();

                if (sheet == null)
                {
                    return BadRequest(new
                    {
                        message = "File không có dữ liệu"
                    });
                }

                // Kiểm tra tiêu đề
                if (sheet.Cell(1, 1).GetString().Trim() != "Tên môn học" ||
                    sheet.Cell(1, 2).GetString().Trim() != "Mô tả")
                {
                    return BadRequest(new
                    {
                        message = "File không đúng mẫu nhập môn học"
                    });
                }

                int lastRow =
                    sheet.LastRowUsed()?.RowNumber() ?? 1;

                // Giới hạn số dòng
                if (lastRow > 1001)
                {
                    return BadRequest(new
                    {
                        message = "Chỉ nhập tối đa 1000 môn học"
                    });
                }

                // Lấy tên môn học đã tồn tại
                var existingNames = await _context.Subjects
                    .Select(s => s.SubjectName)
                    .ToListAsync();

                var names = new HashSet<string>(
                    existingNames.Select(n => n.Trim()),
                    StringComparer.OrdinalIgnoreCase
                );

                var newSubjects = new List<Subject>();
                var errors = new List<string>();

                int skipped = 0;

                // Đọc từng dòng Excel
                for (int row = 2; row <= lastRow; row++)
                {
                    if (sheet.Cell(row, 1).HasFormula ||
                        sheet.Cell(row, 2).HasFormula)
                    {
                        errors.Add(
                            $"Dòng {row}: Không hỗ trợ công thức"
                        );

                        skipped++;
                        continue;
                    }

                    string name = sheet.Cell(row, 1)
                        .GetString().Trim();

                    string description = sheet.Cell(row, 2)
                        .GetString().Trim();

                    // Kiểm tra tên môn học
                    if (string.IsNullOrWhiteSpace(name))
                    {
                        errors.Add(
                            $"Dòng {row}: Thiếu tên môn học"
                        );

                        skipped++;
                        continue;
                    }

                    if (name.Length > 100)
                    {
                        errors.Add(
                            $"Dòng {row}: Tên môn học quá dài"
                        );

                        skipped++;
                        continue;
                    }

                    // Kiểm tra trùng
                    if (names.Contains(name))
                    {
                        errors.Add(
                            $"Dòng {row}: Môn học đã tồn tại"
                        );

                        skipped++;
                        continue;
                    }

                    // Thêm môn học mới
                    newSubjects.Add(new Subject
                    {
                        SubjectName = name,
                        Description = description
                    });

                    names.Add(name);
                }

                // Lưu vào database
                _context.Subjects.AddRange(newSubjects);

                try
                {
                    await _context.SaveChangesAsync();
                }
                catch (DbUpdateException)
                {
                    return Conflict(new
                    {
                        message = "Không thể lưu dữ liệu. Kiểm tra dữ liệu trùng hoặc ràng buộc SQL Server."
                    });
                }

                return Ok(new
                {
                    message = "Hoàn tất nhập dữ liệu Excel",
                    imported = newSubjects.Count,
                    skipped,
                    errors
                });
            }
        }
    }
}
