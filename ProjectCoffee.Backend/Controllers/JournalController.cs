using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProjectCoffee.Backend.Data;
using ProjectCoffee.Backend.DTOs;
using ProjectCoffee.Backend.Models;
using ProjectCoffee.Backend.Services;

namespace ProjectCoffee.Backend.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class JournalController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public JournalController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<FlavorJournal>>> GetJournal()
        {
            var currentUserEmail = User.GetUserEmail();
            if (string.IsNullOrEmpty(currentUserEmail))
            {
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            var entries = await _context.FlavorJournal
                .AsNoTracking()
                .Where(j => j.UserEmail != null && j.UserEmail.ToLower() == currentUserEmail)
                .OrderByDescending(j => j.CreatedAt)
                .ToListAsync();

            return Ok(entries);
        }

        [HttpPost]
        public async Task<ActionResult<FlavorJournal>> PostJournal([FromBody] CreateJournalRequest request)
        {
            var currentUserId = User.GetUserId();
            var currentUserEmail = User.GetUserEmail();
            if (currentUserId == null || string.IsNullOrEmpty(currentUserEmail))
            {
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            if (request.OrderId.HasValue)
            {
                var order = await _context.Orders.AsNoTracking().FirstOrDefaultAsync(o => o.Id == request.OrderId.Value);
                if (order == null)
                {
                    return NotFound(new { message = "Không tìm thấy đơn hàng liên quan." });
                }

                var isOrderOwner = (order.UserId != null && order.UserId == currentUserId) ||
                                   string.Equals(order.UserEmail, currentUserEmail, StringComparison.OrdinalIgnoreCase);

                if (!isOrderOwner && !User.IsAdmin())
                {
                    return Forbid();
                }
            }

            var journal = new FlavorJournal
            {
                UserEmail = currentUserEmail,
                ProductId = request.ProductId,
                OrderId = request.OrderId,
                Rating = request.Rating,
                Note = request.Note?.Trim(),
                CreatedAt = DateTime.UtcNow
            };

            _context.FlavorJournal.Add(journal);
            await _context.SaveChangesAsync();
            return Ok(journal);
        }

        [HttpGet("previous/{productId:int}")]
        public async Task<ActionResult<FlavorJournal>> GetPreviousNote(int productId)
        {
            var currentUserEmail = User.GetUserEmail();
            if (string.IsNullOrEmpty(currentUserEmail))
            {
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            var journal = await _context.FlavorJournal
                .AsNoTracking()
                .Where(j => j.ProductId == productId && j.UserEmail != null && j.UserEmail.ToLower() == currentUserEmail)
                .OrderByDescending(j => j.CreatedAt)
                .FirstOrDefaultAsync();

            if (journal == null)
            {
                return NotFound();
            }

            return Ok(journal);
        }
    }
}
