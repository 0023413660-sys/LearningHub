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
    [Authorize]
    public class FavoritesController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public FavoritesController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Lấy danh sách tài liệu yêu thích
        [HttpGet]
        public async Task<IActionResult> GetMyFavorites()
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var favorites = await _context.Favorites
                .Where(f =>
                    f.UserId == userId &&
                    f.DocumentId != null &&
                    f.Document != null &&
                    f.Document.Status == "Approved")
                .OrderByDescending(f => f.CreatedAt)
                .Select(f => new
                {
                    f.FavoriteId,
                    f.DocumentId,
                    f.Document!.Title,
                    f.Document.Description,
                    f.Document.FileType,
                    f.Document.FileSize,
                    f.Document.SubjectId,
                    f.Document.CategoryId,
                    f.Document.DownloadCount,
                    f.Document.ViewCount,
                    f.CreatedAt
                })
                .ToListAsync();

            return Ok(new
            {
                totalFavorites = favorites.Count,
                favorites
            });
        }

        // 2. Thêm tài liệu yêu thích
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] FavoriteDto dto)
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

            var document = await _context.Documents
                .FirstOrDefaultAsync(d =>
                    d.DocumentId == dto.DocumentId &&
                    d.Status == "Approved");

            if (document == null)
            {
                return NotFound(new
                {
                    message = "Tài liệu không tồn tại hoặc chưa được duyệt"
                });
            }

            var exists = await _context.Favorites
                .AnyAsync(f =>
                    f.UserId == userId &&
                    f.DocumentId == dto.DocumentId);

            if (exists)
            {
                return Conflict(new
                {
                    message = "Tài liệu đã có trong danh sách yêu thích"
                });
            }

            var favorite = new Favorite
            {
                UserId = userId,
                DocumentId = dto.DocumentId,
                CourseId = null,
                CreatedAt = DateTime.Now
            };

            _context.Favorites.Add(favorite);
            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                message = "Thêm tài liệu yêu thích thành công",
                favorite.FavoriteId,
                favorite.UserId,
                favorite.DocumentId,
                favorite.CreatedAt
            });
        }

        // 3. Xóa tài liệu khỏi danh sách yêu thích
        [HttpDelete("{documentId}")]
        public async Task<IActionResult> Delete(int documentId)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var favorite = await _context.Favorites
                .FirstOrDefaultAsync(f =>
                    f.UserId == userId &&
                    f.DocumentId == documentId);

            if (favorite == null)
            {
                return NotFound(new
                {
                    message = "Tài liệu không có trong danh sách yêu thích"
                });
            }

            _context.Favorites.Remove(favorite);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Đã xóa tài liệu khỏi danh sách yêu thích",
                documentId
            });
        }

        // 4. Kiểm tra tài liệu đã được yêu thích chưa
        [HttpGet("check/{documentId}")]
        public async Task<IActionResult> CheckFavorite(
            int documentId)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var exists = await _context.Favorites
                .AnyAsync(f =>
                    f.UserId == userId &&
                    f.DocumentId == documentId);

            return Ok(new
            {
                documentId,
                isFavorite = exists
            });
        }
    }
}   