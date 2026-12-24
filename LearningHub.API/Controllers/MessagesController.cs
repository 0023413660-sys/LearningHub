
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
    public class MessagesController : ControllerBase
    {
        private readonly LearningHubContext _context;

        public MessagesController(LearningHubContext context)
        {
            _context = context;
        }

        private int GetUserId()
        {
            var claim = User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            return int.TryParse(claim, out int id) ? id : 0;
        }

        // 1. Gửi tin nhắn
        [HttpPost]
        public async Task<IActionResult> SendMessage(
            [FromBody] MessageDto dto)
        {
            int senderId = GetUserId();

            if (senderId <= 0)
                return Unauthorized();

            var sender = await _context.Users
                .FirstOrDefaultAsync(u => u.UserId == senderId);

            if (sender == null)
                return Unauthorized();

            if (senderId == dto.ReceiverId)
                return BadRequest(new
                {
                    message = "Không thể gửi tin nhắn cho chính mình"
                });

            if (string.IsNullOrWhiteSpace(dto.Content))
                return BadRequest(new
                {
                    message = "Nội dung tin nhắn không được để trống"
                });

            var receiver = await _context.Users
                .FirstOrDefaultAsync(u =>
                    u.UserId == dto.ReceiverId);

            if (receiver == null)
                return NotFound(new
                {
                    message = "Người nhận không tồn tại"
                });

            var message = new Message
            {
                SenderId = senderId,
                ReceiverId = dto.ReceiverId,
                Content = dto.Content.Trim(),
                IsRead = false,
                SentAt = DateTime.Now
            };

            _context.Messages.Add(message);

            var notification = new Notification
            {
                UserId = dto.ReceiverId,
                Title = "Bạn có tin nhắn mới",
                Content = "Bạn vừa nhận được một tin nhắn mới trên LearningHub.",
                IsRead = false,
                CreatedAt = DateTime.Now
            };

            _context.Notifications.Add(notification);

            await _context.SaveChangesAsync();

            return StatusCode(201, new
            {
                message = "Gửi tin nhắn thành công",
                message.MessageId,
                message.SenderId,
                SenderName = sender.FullName,
                SenderAvatar = sender.Avatar,
                message.ReceiverId,
                ReceiverName = receiver.FullName,
                ReceiverAvatar = receiver.Avatar,
                message.Content,
                message.IsRead,
                message.SentAt
            });
        }

        // 2. Hộp thư đến
        [HttpGet("inbox")]
        public async Task<IActionResult> GetInbox()
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var messages = await _context.Messages
                .Where(m => m.ReceiverId == userId)
                .OrderByDescending(m => m.SentAt)
                .ThenByDescending(m => m.MessageId)
                .Select(m => new
                {
                    m.MessageId,
                    m.SenderId,
                    SenderName = m.Sender.FullName,
                    SenderAvatar = m.Sender.Avatar,
                    m.ReceiverId,
                    ReceiverName = m.Receiver.FullName,
                    ReceiverAvatar = m.Receiver.Avatar,
                    m.Content,
                    m.IsRead,
                    m.SentAt
                })
                .ToListAsync();

            return Ok(new
            {
                totalMessages = messages.Count,
                unreadMessages = messages.Count(m => !m.IsRead),
                messages
            });
        }

        // 3. Tin nhắn đã gửi
        [HttpGet("sent")]
        public async Task<IActionResult> GetSentMessages()
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var messages = await _context.Messages
                .Where(m => m.SenderId == userId)
                .OrderByDescending(m => m.SentAt)
                .ThenByDescending(m => m.MessageId)
                .Select(m => new
                {
                    m.MessageId,
                    m.SenderId,
                    SenderName = m.Sender.FullName,
                    SenderAvatar = m.Sender.Avatar,
                    m.ReceiverId,
                    ReceiverName = m.Receiver.FullName,
                    ReceiverAvatar = m.Receiver.Avatar,
                    m.Content,
                    m.IsRead,
                    m.SentAt
                })
                .ToListAsync();

            return Ok(new
            {
                totalMessages = messages.Count,
                messages
            });
        }

        // 4. Lịch sử cuộc trò chuyện
        [HttpGet("conversation/{userId:int}")]
        public async Task<IActionResult> GetConversation(int userId)
        {
            int currentUserId = GetUserId();

            if (currentUserId <= 0)
                return Unauthorized();

            if (currentUserId == userId)
                return BadRequest(new
                {
                    message = "Không thể trò chuyện với chính mình"
                });

            var otherUser = await _context.Users
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (otherUser == null)
                return NotFound(new
                {
                    message = "Người dùng không tồn tại"
                });

            var messages = await _context.Messages
                .Where(m =>
                    (m.SenderId == currentUserId &&
                     m.ReceiverId == userId)
                    ||
                    (m.SenderId == userId &&
                     m.ReceiverId == currentUserId))
                .OrderBy(m => m.SentAt)
                .ThenBy(m => m.MessageId)
                .Select(m => new
                {
                    m.MessageId,
                    m.SenderId,
                    SenderName = m.Sender.FullName,
                    SenderAvatar = m.Sender.Avatar,
                    m.ReceiverId,
                    ReceiverName = m.Receiver.FullName,
                    ReceiverAvatar = m.Receiver.Avatar,
                    m.Content,
                    m.IsRead,
                    m.SentAt,
                    IsMine = m.SenderId == currentUserId
                })
                .ToListAsync();

            return Ok(new
            {
                otherUser.UserId,
                otherUser.FullName,
                otherUser.Avatar,
                otherUser.Email,
                totalMessages = messages.Count,
                messages
            });
        }

        // 5. Đánh dấu tin nhắn đã đọc
        [HttpPut("read/{id:int}")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var message = await _context.Messages
                .FirstOrDefaultAsync(m =>
                    m.MessageId == id &&
                    m.ReceiverId == userId);

            if (message == null)
                return NotFound(new
                {
                    message = "Không tìm thấy tin nhắn"
                });

            message.IsRead = true;

            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = "Đã đánh dấu tin nhắn là đã đọc",
                message.MessageId,
                message.IsRead
            });
        }

        // 6. Đánh dấu tất cả đã đọc
        [HttpPut("read-all")]
        public async Task<IActionResult> MarkAllAsRead()
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            int updated = await _context.Messages
                .Where(m =>
                    m.ReceiverId == userId &&
                    !m.IsRead)
                .ExecuteUpdateAsync(setters =>
                    setters.SetProperty(
                        m => m.IsRead, true));

            return Ok(new
            {
                message = "Đã đọc tất cả tin nhắn",
                updatedMessages = updated
            });
        }

        // 7. Đếm tin nhắn chưa đọc
        [HttpGet("unread-count")]
        public async Task<IActionResult> GetUnreadCount()
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            int unreadCount = await _context.Messages
                .CountAsync(m =>
                    m.ReceiverId == userId &&
                    !m.IsRead);

            return Ok(new
            {
                unreadCount
            });
        }


        // 8. Danh sách người dùng có thể liên hệ
        [HttpGet("contacts")]
        public async Task<IActionResult> GetContacts(string? keyword)
        {
            int userId = GetUserId();

            if (userId <= 0)
                return Unauthorized();

            var query = _context.Users
                .Where(u => u.UserId != userId && u.IsActive);

            if (!string.IsNullOrWhiteSpace(keyword))
            {
                keyword = keyword.Trim();

                query = query.Where(u =>
                    u.FullName.Contains(keyword) ||
                    u.Email.Contains(keyword));
            }

            var contacts = await query
                .OrderBy(u => u.FullName)
                .Select(u => new
                {
                    u.UserId,
                    u.FullName,
                    u.Email,
                    u.RoleId,
                    u.Avatar
                })
                .ToListAsync();

            return Ok(new
            {
                totalContacts = contacts.Count,
                contacts
            });
        }

    }
}
