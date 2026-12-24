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
    public class DocumentsController : ControllerBase
    {
        private readonly LearningHubContext _context;
        private readonly IWebHostEnvironment _environment;

        public DocumentsController(
            LearningHubContext context,
            IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        // 1. Lấy danh sách tài liệu
        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var documents = await _context.Documents
                .Where(d => d.Status == "Approved")
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    d.Description,
                    d.FileType,
                    d.FileSize,
                    d.SubjectId,
                    d.CategoryId,
                    d.UserId,
                    d.DownloadCount,
                    d.ViewCount,
                    d.Status,
                    d.CreatedAt
                })
                .ToListAsync();

            return Ok(documents);
        }

        // 2. Xem chi tiết tài liệu
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var document = await _context.Documents
                .FirstOrDefaultAsync(d =>
                    d.DocumentId == id &&
                    d.Status == "Approved");

            if (document == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài liệu"
                });
            }

            document.ViewCount =
                (document.ViewCount ?? 0) + 1;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                document.DocumentId,
                document.Title,
                document.Description,
                document.FileType,
                document.FileSize,
                document.SubjectId,
                document.CategoryId,
                document.DownloadCount,
                document.ViewCount,
                document.Status,
                document.CreatedAt
            });
        }

        // 3. Tìm kiếm tài liệu
        [HttpGet("search")]
        public async Task<IActionResult> Search(
            string keyword = "")
        {
            var documents = await _context.Documents
                .Where(d => d.Status == "Approved" &&
                    (d.Title.Contains(keyword) ||
                    (d.Description != null &&
                     d.Description.Contains(keyword))))
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    d.Description,
                    d.FileType,
                    d.SubjectId,
                    d.CategoryId,
                    d.DownloadCount,
                    d.ViewCount
                })
                .ToListAsync();

            return Ok(documents);
        }

        // 4. Tải tài liệu lên
        [Authorize]
        [HttpPost("upload")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(25 * 1024 * 1024)]
        public async Task<IActionResult> Upload(
            [FromForm] DocumentUploadDto dto)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized(new
                {
                    message = "Không xác định được người dùng"
                });
            }

            if (!await _context.Users
                .AnyAsync(u => u.UserId == userId))
            {
                return Unauthorized();
            }

            if (dto.File == null || dto.File.Length == 0)
            {
                return BadRequest(new
                {
                    message = "Vui lòng chọn tài liệu"
                });
            }

            // Giới hạn dung lượng 20 MB
            if (dto.File.Length > 20 * 1024 * 1024)
            {
                return BadRequest(new
                {
                    message = "Tài liệu không được vượt quá 20 MB"
                });
            }

            // Kiểm tra định dạng file
            var allowedExtensions = new[]
            {
                ".pdf", ".doc", ".docx",
                ".ppt", ".pptx", ".xls",
                ".xlsx", ".txt"
            };

            var extension = Path.GetExtension(
                dto.File.FileName).ToLowerInvariant();

            if (!allowedExtensions.Contains(extension))
            {
                return BadRequest(new
                {
                    message = "Định dạng file không được hỗ trợ"
                });
            }

            // Kiểm tra môn học
            if (!await _context.Subjects.AnyAsync(
                s => s.SubjectId == dto.SubjectId))
            {
                return BadRequest(new
                {
                    message = "Môn học không tồn tại"
                });
            }

            // Kiểm tra danh mục
            if (!await _context.Categories.AnyAsync(
                c => c.CategoryId == dto.CategoryId))
            {
                return BadRequest(new
                {
                    message = "Danh mục không tồn tại"
                });
            }

            // Tạo đường dẫn lưu tài liệu
            var folderPath = Path.Combine(
                _environment.ContentRootPath,
                "Uploads",
                "Documents");

            Directory.CreateDirectory(folderPath);

            // Tạo tên file duy nhất
            var fileName = Guid.NewGuid().ToString()
                + extension;

            var filePath = Path.Combine(
                folderPath, fileName);

            var document = new Document
            {
                Title = dto.Title.Trim(),
                Description = dto.Description,
                FilePath = "Uploads/Documents/" + fileName,
                FileType = extension,
                FileSize = dto.File.Length,
                SubjectId = dto.SubjectId,
                CategoryId = dto.CategoryId,
                UserId = userId,
                DownloadCount = 0,
                ViewCount = 0,
                Status = "Pending",
                CreatedAt = DateTime.Now
            };

            try
            {
                using (var stream = new FileStream(
                    filePath, FileMode.CreateNew))
                {
                    await dto.File.CopyToAsync(stream);
                }

                _context.Documents.Add(document);
                await _context.SaveChangesAsync();
            }
            catch
            {
                if (System.IO.File.Exists(filePath))
                {
                    System.IO.File.Delete(filePath);
                }

                throw;
            }

            return StatusCode(201, new
            {
                message = "Tải tài liệu lên thành công",
                document.DocumentId,
                document.Title,
                document.FileType,
                document.FileSize,
                document.Status,
                document.CreatedAt
            });
        }

        // 5. Danh sách tài liệu chờ duyệt
        [Authorize(Roles = "Admin")]
        [HttpGet("pending")]
        public async Task<IActionResult> GetPending()
        {
            var documents = await _context.Documents
                .Where(d => d.Status == "Pending")
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    d.Description,
                    d.FileType,
                    d.FileSize,
                    d.SubjectId,
                    d.CategoryId,
                    d.UserId,
                    d.Status,
                    d.CreatedAt
                })
                .ToListAsync();

            return Ok(documents);
        }

        // 6. Duyệt tài liệu
        [Authorize(Roles = "Admin")]
        [HttpPut("approve/{id}")]
        public async Task<IActionResult> Approve(int id)
        {
            var document = await _context.Documents
                .FindAsync(id);

            if (document == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài liệu"
                });
            }

            if (document.Status != "Pending")
            {
                return BadRequest(new
                {
                    message = "Tài liệu không ở trạng thái chờ duyệt"
                });
            }

            document.Status = "Approved";
            // Thông báo tài liệu đã được duyệt
            _context.Notifications.Add(new Notification
            {
                UserId = document.UserId,
                Title = "Tài liệu đã được duyệt",
                Content = $"Tài liệu '{document.Title}' của bạn đã được Admin phê duyệt.",
                IsRead = false,
                CreatedAt = DateTime.Now
            });
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Duyệt tài liệu thành công",
                document.DocumentId,
                document.Title,
                document.Status
            });
        }

        // 7. Từ chối tài liệu
        [Authorize(Roles = "Admin")]
        [HttpPut("reject/{id}")]
        public async Task<IActionResult> Reject(int id)
        {
            var document = await _context.Documents
                .FindAsync(id);

            if (document == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài liệu"
                });
            }

            if (document.Status != "Pending")
            {
                return BadRequest(new
                {
                    message = "Tài liệu không ở trạng thái chờ duyệt"
                });
            }

            document.Status = "Rejected";
            _context.Notifications.Add(new Notification
            {
                UserId = document.UserId,
                Title = "Tài liệu bị từ chối",
                Content = $"Tài liệu '{document.Title}' của bạn chưa được phê duyệt. Vui lòng kiểm tra và cập nhật lại tài liệu.",
                IsRead = false,
                CreatedAt = DateTime.Now
            });
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Từ chối tài liệu thành công",
                document.DocumentId,
                document.Title,
                document.Status
            });
        }

        // 8. Tải tài liệu xuống và lưu lịch sử
        [Authorize]
        [HttpGet("download/{id}")]
        public async Task<IActionResult> DownloadDocument(int id)
        {
            if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out int userId))
                return Unauthorized(new { message = "Vui lòng đăng nhập" });

            if (!await _context.Users.AnyAsync(u => u.UserId == userId))
                return Unauthorized();

            var document = await _context.Documents.FirstOrDefaultAsync(d =>
                d.DocumentId == id && d.Status == "Approved");

            if (document == null)
                return NotFound(new { message = "Tài liệu không tồn tại hoặc chưa được duyệt" });

            var filePath = Path.Combine(_environment.ContentRootPath,
                "Uploads", "Documents", Path.GetFileName(document.FilePath));

            if (!System.IO.File.Exists(filePath))
                return NotFound(new { message = "Không tìm thấy file tài liệu" });

            var fileBytes = await System.IO.File.ReadAllBytesAsync(filePath);

            await using var transaction = await _context.Database.BeginTransactionAsync();
            var updated = await _context.Documents
                .Where(d => d.DocumentId == id && d.Status == "Approved")
                .ExecuteUpdateAsync(setters => setters.SetProperty(
                    d => d.DownloadCount, d => (d.DownloadCount ?? 0) + 1));

            if (updated == 0)
                return NotFound(new { message = "Tài liệu không còn khả dụng" });

            _context.Downloads.Add(new Download
            {
                UserId = userId,
                DocumentId = id,
                DownloadedAt = DateTime.Now
            });
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            return File(fileBytes, "application/octet-stream",
                document.Title + Path.GetExtension(filePath));

        }

        // 9. Chỉnh sửa tài liệu
        [Authorize]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
    int id, [FromBody] DocumentDto dto)
        {
            // Kiểm tra người dùng đăng nhập
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized(new
                {
                    message = "Vui lòng đăng nhập"
                });
            }

            // Tìm tài liệu
            var document = await _context.Documents
                .FindAsync(id);

            if (document == null || document.Status == "Deleted")
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài liệu"
                });
            }

            // Kiểm tra quyền chỉnh sửa
            bool isAdmin = User.IsInRole("Admin");

            if (document.UserId != userId && !isAdmin)
            {
                return StatusCode(403, new
                {
                    message = "Bạn không có quyền chỉnh sửa tài liệu này"
                });
            }

            // Kiểm tra tiêu đề
            if (string.IsNullOrWhiteSpace(dto.Title))
            {
                return BadRequest(new
                {
                    message = "Vui lòng nhập tiêu đề"
                });
            }

            // Kiểm tra môn học
            if (!await _context.Subjects.AnyAsync(
                s => s.SubjectId == dto.SubjectId))
            {
                return BadRequest(new
                {
                    message = "Môn học không tồn tại"
                });
            }

            // Kiểm tra danh mục
            if (!await _context.Categories.AnyAsync(
                c => c.CategoryId == dto.CategoryId))
            {
                return BadRequest(new
                {
                    message = "Danh mục không tồn tại"
                });
            }

            // Cập nhật thông tin tài liệu
            document.Title = dto.Title.Trim();
            document.Description = dto.Description;
            document.SubjectId = dto.SubjectId;
            document.CategoryId = dto.CategoryId;

            // Sinh viên chỉnh sửa phải chờ duyệt lại
            if (!isAdmin)
            {
                document.Status = "Pending";
            }

            // Lưu thay đổi vào SQL Server
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật tài liệu thành công",
                document.DocumentId,
                document.Title,
                document.Description,
                document.SubjectId,
                document.CategoryId,
                document.Status
            });
        }

        // 10. Xóa tài liệu (xóa mềm)
        [Authorize]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
                return Unauthorized(new { message = "Vui lòng đăng nhập" });

            if (!await _context.Users.AnyAsync(u => u.UserId == userId))
                return Unauthorized();

            var document = await _context.Documents
                .FirstOrDefaultAsync(d => d.DocumentId == id &&
                    d.Status != "Deleted");

            if (document == null)
                return NotFound(new { message = "Không tìm thấy tài liệu" });

            bool isAdmin = User.IsInRole("Admin");
            if (document.UserId != userId && !isAdmin)
                return StatusCode(403, new
                {
                    message = "Bạn không có quyền xóa tài liệu này"
                });

            document.Status = "Deleted";
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Xóa tài liệu thành công",
                document.DocumentId,
                document.Title,
                document.Status
            });
        }

        // 11. Lấy danh sách tài liệu cá nhân
        [Authorize]
        [HttpGet("my-documents")]
        public async Task<IActionResult> GetMyDocuments()
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized(new
                {
                    message = "Vui lòng đăng nhập"
                });
            }

            var documents = await _context.Documents
                .Where(d =>
                    d.UserId == userId &&
                    d.Status != "Deleted")
                .OrderByDescending(d => d.CreatedAt)
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    d.Description,
                    d.FileType,
                    d.FileSize,
                    d.SubjectId,
                    d.CategoryId,
                    d.UserId,
                    d.DownloadCount,
                    d.ViewCount,
                    d.Status,
                    d.CreatedAt
                })
                .ToListAsync();

            return Ok(documents);
        }
        // 12. Admin: danh sách tất cả tài liệu
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/all")]
        public async Task<IActionResult> GetAdminAll()
        {
            var documents = await _context.Documents
                .AsNoTracking()
                .OrderByDescending(d => d.CreatedAt)
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    d.Description,
                    d.FileType,
                    d.FileSize,
                    d.SubjectId,
                    SubjectName = _context.Subjects.Where(s => s.SubjectId == d.SubjectId)
                        .Select(s => s.SubjectName).FirstOrDefault(),
                    d.CategoryId,
                    CategoryName = _context.Categories.Where(c => c.CategoryId == d.CategoryId)
                        .Select(c => c.CategoryName).FirstOrDefault(),
                    d.UserId,
                    FullName = _context.Users.Where(u => u.UserId == d.UserId)
                        .Select(u => u.FullName).FirstOrDefault(),
                    d.DownloadCount,
                    d.ViewCount,
                    d.Status,
                    d.CreatedAt
                })
                .ToListAsync();

            return Ok(documents);
        }

        // 13. Admin: xem thông tin tài liệu ở mọi trạng thái
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/{id:int}")]
        public async Task<IActionResult> GetAdminDetail(int id)
        {
            var document = await _context.Documents.AsNoTracking()
                .Where(d => d.DocumentId == id)
                .Select(d => new
                {
                    d.DocumentId,
                    d.Title,
                    d.Description,
                    d.FileType,
                    d.FileSize,
                    d.SubjectId,
                    d.CategoryId,
                    d.UserId,
                    d.DownloadCount,
                    d.ViewCount,
                    d.Status,
                    d.CreatedAt
                }).FirstOrDefaultAsync();
            if (document == null)
                return NotFound(new { message = "Không tìm thấy tài liệu" });
            return Ok(document);
        }

        // 14. Admin: tải file để kiểm tra, không tăng lượt tải
        [Authorize(Roles = "Admin")]
        [HttpGet("admin/download/{id:int}")]
        public async Task<IActionResult> AdminDownload(int id)
        {
            var document = await _context.Documents.AsNoTracking()
                .FirstOrDefaultAsync(d => d.DocumentId == id && d.Status != "Deleted");
            if (document == null || string.IsNullOrWhiteSpace(document.FilePath))
                return NotFound(new { message = "Không tìm thấy tài liệu" });
            var filePath = Path.Combine(_environment.ContentRootPath,
                "Uploads", "Documents", Path.GetFileName(document.FilePath));
            if (!System.IO.File.Exists(filePath))
                return NotFound(new { message = "Không tìm thấy file tài liệu" });
            return PhysicalFile(filePath, "application/octet-stream",
                document.Title + Path.GetExtension(filePath));
        }

    }
}
