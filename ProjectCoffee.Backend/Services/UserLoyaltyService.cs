using Microsoft.EntityFrameworkCore;
using ProjectCoffee.Backend.Data;
using ProjectCoffee.Backend.Models;

namespace ProjectCoffee.Backend.Services
{
    public class UserLoyaltyService
    {
        public const int SecretMenuUnlockThreshold = 5;

        private readonly ApplicationDbContext _context;

        public UserLoyaltyService(ApplicationDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Computes total purchased item quantities for a user across all completed orders.
        /// Falls back to 1 unit per legacy order when no OrderDetails rows exist.
        /// </summary>
        public async Task<int> GetPurchasedItemCountAsync(User user)
        {
            var normalizedEmail = (user.Email ?? string.Empty).Trim().ToLowerInvariant();

            var orderQuantities = await _context.Orders
                .AsNoTracking()
                .Where(o =>
                    o.Status != null &&
                    (o.Status.Trim().ToLower() == "completed" || o.Status.Trim() == "Đã hoàn thành") &&
                    (o.UserId == user.Id ||
                     (!string.IsNullOrEmpty(normalizedEmail) &&
                      o.UserEmail != null &&
                      o.UserEmail.Trim().ToLower() == normalizedEmail)))
                .Select(o => _context.OrderDetails
                    .Where(d => d.OrderId == o.Id)
                    .Sum(d => (int?)d.Quantity) ?? 0)
                .ToListAsync();

            return orderQuantities.Sum(qty => qty > 0 ? qty : 1);
        }

        /// <summary>
        /// Synchronizes User.TotalOrders and User.IsCoffeeLover strictly from completed orders.
        /// Keeps Secret Menu locked until the user has >= 5 completed items, and preserves access across new orders.
        /// </summary>
        public async Task<bool> SyncUserLoyaltyAsync(User user, bool allowRevoke = true)
        {
            var purchasedCount = await GetPurchasedItemCountAsync(user);
            var shouldUnlock = allowRevoke
                ? purchasedCount >= SecretMenuUnlockThreshold
                : (user.IsCoffeeLover || purchasedCount >= SecretMenuUnlockThreshold);

            var changed = user.TotalOrders != purchasedCount || user.IsCoffeeLover != shouldUnlock;
            user.TotalOrders = purchasedCount;
            user.IsCoffeeLover = shouldUnlock;

            return changed;
        }
    }
}
