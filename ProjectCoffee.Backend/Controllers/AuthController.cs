using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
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
    public class AuthController : ControllerBase
    {
        private const int MaxFailedAttempts = 5;
        private static readonly TimeSpan LockoutDuration = TimeSpan.FromMinutes(15);

        private static readonly HashSet<string> WeakPasswords = new(StringComparer.OrdinalIgnoreCase)
        {
            "12345678", "123456789", "1234567890", "password", "password123",
            "qwerty123", "admin123", "admin1234", "letmein123", "welcome123",
            "iloveyou", "abc12345", "11111111", "00000000"
        };

        private readonly ApplicationDbContext _context;
        private readonly IPasswordHasher<User> _passwordHasher;
        private readonly AuthTokenService _tokenService;
        private readonly UserLoyaltyService _loyaltyService;

        public AuthController(
            ApplicationDbContext context,
            IPasswordHasher<User> passwordHasher,
            AuthTokenService tokenService,
            UserLoyaltyService loyaltyService)
        {
            _context = context;
            _passwordHasher = passwordHasher;
            _tokenService = tokenService;
            _loyaltyService = loyaltyService;
        }

        [HttpPost("register")]
        [AllowAnonymous]
        public async Task<ActionResult<AuthUserResponse>> Register([FromBody] RegisterRequest request)
        {
            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            var trimmedName = request.FullName.Trim();

            if (WeakPasswords.Contains(request.Password) ||
                string.Equals(request.Password, normalizedEmail, StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new { message = "Mật khẩu quá yếu hoặc trùng với email. Vui lòng chọn mật khẩu an toàn hơn." });
            }

            var emailExists = await _context.Users.AnyAsync(u => u.Email == normalizedEmail);
            if (emailExists)
            {
                return Conflict(new { message = "Email này đã được đăng ký." });
            }

            var username = await GenerateUniqueUsernameAsync(normalizedEmail);

            var user = new User
            {
                Name = trimmedName,
                Email = normalizedEmail,
                Username = username,
                Role = "user", // Server-enforced default role (never accept role from client)
                Points = 0,
                TotalOrders = 0,
                IsCoffeeLover = false,
                FailedLoginAttempts = 0,
                CreatedAt = DateTime.UtcNow
            };

            user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(Me), new { }, ToAuthUserResponse(user));
        }

        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<ActionResult<AuthUserResponse>> Login([FromBody] LoginRequest request)
        {
            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == normalizedEmail);

            if (user == null)
            {
                return Unauthorized(new { message = "Email hoặc mật khẩu không chính xác." });
            }

            if (user.LockoutEnd.HasValue && user.LockoutEnd.Value > DateTime.UtcNow)
            {
                return StatusCode(StatusCodes.Status429TooManyRequests, new
                {
                    message = "Tài khoản tạm thời bị khóa do đăng nhập sai nhiều lần. Vui lòng thử lại sau."
                });
            }

            var verifyResult = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password);
            if (verifyResult == PasswordVerificationResult.Failed)
            {
                user.FailedLoginAttempts += 1;
                if (user.FailedLoginAttempts >= MaxFailedAttempts)
                {
                    user.LockoutEnd = DateTime.UtcNow.Add(LockoutDuration);
                    user.FailedLoginAttempts = 0;
                }

                await _context.SaveChangesAsync();
                return Unauthorized(new { message = "Email hoặc mật khẩu không chính xác." });
            }

            if (verifyResult == PasswordVerificationResult.SuccessRehashNeeded)
            {
                user.PasswordHash = _passwordHasher.HashPassword(user, request.Password);
            }

            user.FailedLoginAttempts = 0;
            user.LockoutEnd = null;
            await _loyaltyService.SyncUserLoyaltyAsync(user);
            await _context.SaveChangesAsync();

            var token = _tokenService.GenerateJwtToken(user);
            _tokenService.SetAuthCookie(HttpContext, token);

            return Ok(ToAuthUserResponse(user));
        }

        [HttpPost("logout")]
        [AllowAnonymous]
        public IActionResult Logout()
        {
            _tokenService.ClearAuthCookie(HttpContext);
            return Ok(new { message = "Đăng xuất thành công." });
        }

        [HttpPost("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
        {
            var userId = User.GetUserId();
            if (userId == null)
            {
                _tokenService.ClearAuthCookie(HttpContext);
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId.Value);
            if (user == null)
            {
                _tokenService.ClearAuthCookie(HttpContext);
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            var verifyCurrent = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword);
            if (verifyCurrent == PasswordVerificationResult.Failed)
            {
                return BadRequest(new { message = "Mật khẩu hiện tại không chính xác." });
            }

            if (string.Equals(request.NewPassword, request.CurrentPassword, StringComparison.Ordinal))
            {
                return BadRequest(new { message = "Mật khẩu mới không được trùng với mật khẩu hiện tại." });
            }

            if (WeakPasswords.Contains(request.NewPassword) ||
                string.Equals(request.NewPassword, user.Email, StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new { message = "Mật khẩu mới quá yếu hoặc trùng với email. Vui lòng chọn mật khẩu an toàn hơn." });
            }

            user.PasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
            user.FailedLoginAttempts = 0;
            user.LockoutEnd = null;
            await _loyaltyService.SyncUserLoyaltyAsync(user);
            await _context.SaveChangesAsync();

            var newToken = _tokenService.GenerateJwtToken(user);
            _tokenService.SetAuthCookie(HttpContext, newToken);

            return Ok(new { message = "Đổi mật khẩu thành công." });
        }

        [HttpGet("me")]
        [Authorize]
        public async Task<ActionResult<AuthUserResponse>> Me()
        {
            var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? User.FindFirstValue(JwtRegisteredClaimNames.Sub);

            if (!int.TryParse(userIdClaim, out var userId))
            {
                _tokenService.ClearAuthCookie(HttpContext);
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId);
            if (user == null)
            {
                _tokenService.ClearAuthCookie(HttpContext);
                return Unauthorized(new { message = "Phiên đăng nhập không hợp lệ." });
            }

            if (await _loyaltyService.SyncUserLoyaltyAsync(user))
            {
                await _context.SaveChangesAsync();
            }

            return Ok(ToAuthUserResponse(user));
        }

        private async Task<string> GenerateUniqueUsernameAsync(string normalizedEmail)
        {
            var localPart = normalizedEmail.Split('@')[0];
            var sanitized = new string(localPart.Where(c => char.IsLetterOrDigit(c) || c == '_' || c == '.').ToArray());
            if (string.IsNullOrWhiteSpace(sanitized))
            {
                sanitized = "user";
            }

            if (sanitized.Length > 85)
            {
                sanitized = sanitized[..85];
            }

            var candidate = sanitized;
            if (!await _context.Users.AnyAsync(u => u.Username == candidate))
            {
                return candidate;
            }

            for (var i = 0; i < 10; i++)
            {
                var suffix = Guid.NewGuid().ToString("N")[..8];
                candidate = $"{sanitized}_{suffix}";
                if (!await _context.Users.AnyAsync(u => u.Username == candidate))
                {
                    return candidate;
                }
            }

            return $"user_{Guid.NewGuid():N}"[..32];
        }

        private static AuthUserResponse ToAuthUserResponse(User user) => new()
        {
            Id = user.Id,
            FullName = user.Name,
            Email = user.Email,
            Role = user.Role,
            Points = user.Points,
            TotalOrders = user.TotalOrders,
            IsCoffeeLover = user.IsCoffeeLover || user.TotalOrders >= UserLoyaltyService.SecretMenuUnlockThreshold
        };
    }
}

