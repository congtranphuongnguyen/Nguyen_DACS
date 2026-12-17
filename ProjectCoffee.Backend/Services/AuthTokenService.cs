using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using ProjectCoffee.Backend.Models;

namespace ProjectCoffee.Backend.Services
{
    public class AuthTokenService
    {
        public const string AuthCookieName = "access_token";

        private readonly IConfiguration _configuration;
        private readonly IWebHostEnvironment _environment;

        public AuthTokenService(IConfiguration configuration, IWebHostEnvironment environment)
        {
            _configuration = configuration;
            _environment = environment;
        }

        public string GenerateJwtToken(User user)
        {
            var secretKey = _configuration["Jwt:SecretKey"]
                ?? throw new InvalidOperationException("Jwt:SecretKey is not configured.");

            if (Encoding.UTF8.GetByteCount(secretKey) < 32)
            {
                throw new InvalidOperationException("Jwt:SecretKey must be at least 32 bytes long.");
            }

            var issuer = _configuration["Jwt:Issuer"] ?? "ProjectCoffee.Backend";
            var audience = _configuration["Jwt:Audience"] ?? "ProjectCoffee.Frontend";
            var expiryMinutes = _configuration.GetValue<int?>("Jwt:ExpiryMinutes") ?? 60;

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var normalizedRole = string.IsNullOrWhiteSpace(user.Role)
                ? "user"
                : user.Role.Trim().ToLowerInvariant();

            var claims = new List<Claim>
            {
                new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new(JwtRegisteredClaimNames.Email, user.Email),
                new(ClaimTypes.Email, user.Email),
                new(ClaimTypes.Name, user.Name),
                new(ClaimTypes.Role, normalizedRole),
                new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                notBefore: DateTime.UtcNow,
                expires: DateTime.UtcNow.AddMinutes(expiryMinutes),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public void SetAuthCookie(HttpContext httpContext, string token)
        {
            var expiryMinutes = _configuration.GetValue<int?>("Jwt:ExpiryMinutes") ?? 60;
            var options = BuildCookieOptions(httpContext, DateTimeOffset.UtcNow.AddMinutes(expiryMinutes));
            httpContext.Response.Cookies.Append(AuthCookieName, token, options);
        }

        public void ClearAuthCookie(HttpContext httpContext)
        {
            var options = BuildCookieOptions(httpContext, DateTimeOffset.UtcNow.AddDays(-1));
            httpContext.Response.Cookies.Delete(AuthCookieName, options);
        }

        private CookieOptions BuildCookieOptions(HttpContext httpContext, DateTimeOffset expires)
        {
            // Cross-origin HTTPS requires SameSite=None + Secure=true.
            // Local HTTP development (localhost:5173 -> localhost:5194) uses SameSite=Lax + Secure=false.
            var useSecureCrossSite = httpContext.Request.IsHttps || !_environment.IsDevelopment();

            return new CookieOptions
            {
                HttpOnly = true,
                Secure = useSecureCrossSite,
                SameSite = useSecureCrossSite ? SameSiteMode.None : SameSiteMode.Lax,
                Path = "/",
                IsEssential = true,
                Expires = expires
            };
        }
    }
}

