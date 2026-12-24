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
    public class RatingsController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public RatingsController(LearningHubContext context)
        {
            _context = context;
        }

        // 1. Xem đánh giá theo tài liệu
        [HttpGet("document/{documentId}")]
        public async Task<IActionResult> GetByDocument(
            int documentId)
        {
            var exists = await _context.Documents
                .AnyAsync(d =>
                    d.DocumentId == documentId &&
                    d.Status == "Approved");

            if (!exists)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy tài liệu"
                });
            }

            var ratings = await _context.Ratings
                .Where(r => r.DocumentId == documentId)
                .OrderByDescending(r => r.CreatedAt)
                .Select(r => new
                {
                    r.RatingId,
                    r.DocumentId,
                    r.UserId,
                    r.User.FullName,
                    r.Stars,
                    r.Review,
                    r.CreatedAt
                })
                .ToListAsync();

            var averageStars = ratings.Count > 0
                ? Math.Round(ratings.Average(r => r.Stars), 2)
                : 0;

            return Ok(new
            {
                documentId,
                averageStars,
                totalRatings = ratings.Count,
                fiveStars = ratings.Count(r => r.Stars == 5),
                fourStars = ratings.Count(r => r.Stars == 4),
                threeStars = ratings.Count(r => r.Stars == 3),
                twoStars = ratings.Count(r => r.Stars == 2),
                oneStar = ratings.Count(r => r.Stars == 1),
                ratings
            });
        }

        // 2. Thêm đánh giá
        [Authorize]
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] RatingDto dto)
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

            var existingRating = await _context.Ratings
                .AnyAsync(r =>
                    r.UserId == userId &&
                    r.DocumentId == dto.DocumentId);

            if (existingRating)
            {
                return Conflict(new
                {
                    message = "Bạn đã đánh giá tài liệu này"
                });
            }

            var rating = new Rating
            {
                UserId = userId,
                DocumentId = dto.DocumentId,
                CourseId = null,
                Stars = dto.Stars,
                Review = dto.Review?.Trim(),
                CreatedAt = DateTime.Now
            };

            _context.Ratings.Add(rating);
            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                message = "Đánh giá tài liệu thành công",
                rating.RatingId,
                rating.DocumentId,
                rating.UserId,
                rating.Stars,
                rating.Review,
                rating.CreatedAt
            });
        }

        // 3. Cập nhật đánh giá
        [Authorize]
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(
            int id, [FromBody] RatingUpdateDto dto)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var rating = await _context.Ratings
                .FirstOrDefaultAsync(r =>
                    r.RatingId == id &&
                    r.DocumentId != null);

            if (rating == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy đánh giá"
                });
            }

            if (rating.UserId != userId)
            {
                return StatusCode(403, new
                {
                    message = "Bạn không có quyền sửa đánh giá này"
                });
            }

            if (!await _context.Documents.AnyAsync(d =>
                d.DocumentId == rating.DocumentId &&
                d.Status == "Approved"))
            {
                return NotFound(new
                {
                    message = "Tài liệu không còn khả dụng"
                });
            }

            rating.Stars = dto.Stars;
            rating.Review = dto.Review?.Trim();

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Cập nhật đánh giá thành công",
                rating.RatingId,
                rating.Stars,
                rating.Review
            });
        }

        // 4. Xóa đánh giá
        [Authorize]
        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var userIdClaim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            if (!int.TryParse(userIdClaim, out int userId))
            {
                return Unauthorized();
            }

            var rating = await _context.Ratings
                .FirstOrDefaultAsync(r =>
                    r.RatingId == id &&
                    r.DocumentId != null);

            if (rating == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy đánh giá"
                });
            }

            if (rating.UserId != userId &&
                !User.IsInRole("Admin"))
            {
                return StatusCode(403, new
                {
                    message = "Bạn không có quyền xóa đánh giá này"
                });
            }

            _context.Ratings.Remove(rating);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Xóa đánh giá thành công"
            });
        }
    }
}