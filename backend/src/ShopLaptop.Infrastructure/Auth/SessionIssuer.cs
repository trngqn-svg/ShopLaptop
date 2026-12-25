using System.Buffers.Text;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using ShopLaptop.Core.Auth;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Infrastructure.Identity;

namespace ShopLaptop.Infrastructure.Auth;

// Issues and ends sessions, for AuthService and ProfileService. It checks no credentials: the caller has done that.
public sealed class SessionIssuer(AppDbContext db, UserManager<AppUser> users, IOptions<JwtOptions> jwtOptions)
{
    private static readonly TimeSpan AccessTokenLifetime = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan RefreshTokenLifetime = TimeSpan.FromDays(7);

    private readonly JwtOptions _jwt = jwtOptions.Value;

    public async Task<(AuthResult Result, int RefreshTokenId)> IssueAsync(AppUser user, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var dto = await ToDtoAsync(user, ct);
        var accessExpires = now + AccessTokenLifetime;

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(JwtRegisteredClaimNames.Email, user.Email!),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
        };
        claims.AddRange(dto.Roles.Select(r => new Claim("role", r)));

        var accessToken = new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Issuer = _jwt.Issuer,
            Audience = _jwt.Audience,
            IssuedAt = now,
            NotBefore = now,
            Expires = accessExpires,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwt.Key)), SecurityAlgorithms.HmacSha256),
        });

        var raw = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));
        var refreshExpires = now + RefreshTokenLifetime;
        var refresh = new RefreshToken { UserId = user.Id, TokenHash = Hash(raw), CreatedAt = now, ExpiresAt = refreshExpires };
        db.RefreshTokens.Add(refresh);
        await db.SaveChangesAsync(ct);

        return (new AuthResult(new AuthResponse(accessToken, accessExpires, dto), raw, refreshExpires), refresh.Id);
    }

    public Task RevokeAllAsync(string userId, CancellationToken ct)
        => db.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, DateTime.UtcNow), ct);

    public async Task<UserDto> ToDtoAsync(AppUser user, CancellationToken ct)
    {
        var roles = (await users.GetRolesAsync(user)).Order().ToList();
        var image = await db.UserAvatars.Where(a => a.UserId == user.Id).Select(a => a.Image).SingleOrDefaultAsync(ct);
        return new UserDto(user.Id, user.Email!, user.FullName, user.PhoneNumber, image is null ? null : UserAvatar.ToDataUrl(image), roles);
    }

    public static string Hash(string raw) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(raw)));
}
