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
    public class NotificationsController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public NotificationsController(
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

        // 1. Xem danh sách thông báo cá nhân
        [HttpGet]
        public async Task<IActionResult> GetNotifications(
            bool? isRead)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var query = _context.Notifications
                .Where(n => n.UserId == userId);

            if (isRead.HasValue)
            {
                query = query.Where(n =>
                    n.IsRead == isRead.Value);
            }

            var notifications = await query
                .OrderByDescending(n => n.CreatedAt)
                .ThenByDescending(n => n.NotificationId)
                .Select(n => new
                {
                    n.NotificationId,
                    n.UserId,
                    n.Title,
                    n.Content,
                    n.IsRead,
                    n.CreatedAt
                })
                .ToListAsync();

            int unreadCount = await _context.Notifications
                .CountAsync(n =>
                    n.UserId == userId &&
                    !n.IsRead);

            return Ok(new
            {
                totalNotifications = notifications.Count,
                unreadCount,
                notifications
            });
        }

        // 2. Đếm thông báo chưa đọc
        [HttpGet("unread-count")]
        public async Task<IActionResult> GetUnreadCount()
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            int unreadCount = await _context.Notifications
                .CountAsync(n =>
                    n.UserId == userId &&
                    !n.IsRead);

            return Ok(new
            {
                unreadCount
            });
        }

        // 3. Đánh dấu một thông báo đã đọc
        [HttpPut("read/{id:int}")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var notification = await _context.Notifications
                .FirstOrDefaultAsync(n =>
                    n.NotificationId == id &&
                    n.UserId == userId);

            if (notification == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy thông báo"
                });
            }

            notification.IsRead = true;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Đã đánh dấu thông báo là đã đọc",
                notification.NotificationId,
                notification.IsRead
            });
        }

        // 4. Đánh dấu tất cả thông báo đã đọc
        [HttpPut("read-all")]
        public async Task<IActionResult> MarkAllAsRead()
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            int updated = await _context.Notifications
                .Where(n =>
                    n.UserId == userId &&
                    !n.IsRead)
                .ExecuteUpdateAsync(setters =>
                    setters.SetProperty(
                        n => n.IsRead, true));

            return Ok(new
            {
                message = "Đã đọc tất cả thông báo",
                updatedNotifications = updated
            });
        }

        // 5. Xóa thông báo cá nhân
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var notification = await _context.Notifications
                .FirstOrDefaultAsync(n =>
                    n.NotificationId == id &&
                    n.UserId == userId);

            if (notification == null)
            {
                return NotFound(new
                {
                    message = "Không tìm thấy thông báo"
                });
            }

            _context.Notifications.Remove(notification);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Xóa thông báo thành công",
                notificationId = id
            });
        }

        // 6. Admin gửi thông báo cho một người dùng
        [Authorize(Roles = "Admin")]
        [HttpPost("admin/send")]
        public async Task<IActionResult> Send(
            [FromBody] NotificationDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title) ||
                string.IsNullOrWhiteSpace(dto.Content))
            {
                return BadRequest(new
                {
                    message = "Tiêu đề và nội dung không được để trống"
                });
            }

            var user = await _context.Users
                .FirstOrDefaultAsync(u =>
                    u.UserId == dto.UserId);

            if (user == null)
            {
                return NotFound(new
                {
                    message = "Người dùng không tồn tại"
                });
            }

            var notification = new Notification
            {
                UserId = dto.UserId,
                Title = dto.Title.Trim(),
                Content = dto.Content.Trim(),
                IsRead = false,
                CreatedAt = DateTime.Now
            };

            _context.Notifications.Add(notification);
            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                message = "Gửi thông báo thành công",
                notification.NotificationId,
                notification.UserId,
                ReceiverName = user.FullName,
                notification.Title,
                notification.Content,
                notification.IsRead,
                notification.CreatedAt
            });
        }

        // 7. Admin gửi thông báo cho tất cả sinh viên
        [Authorize(Roles = "Admin")]
        [HttpPost("admin/broadcast")]
        public async Task<IActionResult> Broadcast(
            [FromBody] BroadcastNotificationDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Title) ||
                string.IsNullOrWhiteSpace(dto.Content))
            {
                return BadRequest(new
                {
                    message = "Tiêu đề và nội dung không được để trống"
                });
            }

            // RoleId = 3 là quyền Student
            var studentIds = await _context.Users
                .Where(u => u.RoleId == 3)
                .Select(u => u.UserId)
                .ToListAsync();

            if (studentIds.Count == 0)
            {
                return NotFound(new
                {
                    message = "Không có sinh viên nhận thông báo"
                });
            }

            var now = DateTime.Now;

            var notifications = studentIds
                .Select(userId => new Notification
                {
                    UserId = userId,
                    Title = dto.Title.Trim(),
                    Content = dto.Content.Trim(),
                    IsRead = false,
                    CreatedAt = now
                })
                .ToList();

            _context.Notifications.AddRange(notifications);

            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                message = "Gửi thông báo hàng loạt thành công",
                totalReceivers = studentIds.Count,
                title = dto.Title.Trim(),
                createdAt = now
            });
        }
    }
}