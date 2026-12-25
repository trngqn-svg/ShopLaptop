using System.Buffers.Text;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using ShopLaptop.Core;
using ShopLaptop.Core.Auth;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Infrastructure.Identity;

namespace ShopLaptop.Infrastructure.Auth;

// Contract: docs/api/auth.md.
public sealed class AuthService(AppDbContext db, UserManager<AppUser> users, IOptions<JwtOptions> jwtOptions) : IAuthService
{
    private static readonly TimeSpan AccessTokenLifetime = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan RefreshTokenLifetime = TimeSpan.FromDays(7);
    private const string InvalidCredentials = "Invalid email or password.";

    private readonly JwtOptions _jwt = jwtOptions.Value;

    public async Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var fullName = request.FullName.Trim();
        var user = new AppUser { UserName = request.Email, Email = request.Email, FullName = fullName };

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        ThrowIfFailed(await users.CreateAsync(user, request.Password));
        ThrowIfFailed(await users.AddToRoleAsync(user, Roles.Customer));
        var (result, _) = await IssueAsync(user, ct);
        await tx.CommitAsync(ct);
        return result;
    }

    public async Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var user = await users.FindByEmailAsync(request.Email);
        // Same error for unknown, wrong password and locked out, so callers cannot probe which emails exist.
        if (user is null || await users.IsLockedOutAsync(user))
            throw new UnauthorizedException(InvalidCredentials);
        if (!await users.CheckPasswordAsync(user, request.Password))
        {
            await users.AccessFailedAsync(user);
            throw new UnauthorizedException(InvalidCredentials);
        }

        await users.ResetAccessFailedCountAsync(user);
        return (await IssueAsync(user, ct)).Result;
    }

    public async Task<AuthResult?> RefreshAsync(string? refreshToken, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(refreshToken)) return null;
        var now = DateTime.UtcNow;
        var hash = Hash(refreshToken);
        var token = await db.RefreshTokens.AsNoTracking().SingleOrDefaultAsync(t => t.TokenHash == hash, ct);
        if (token is null || token.ExpiresAt <= now) return null;

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        // Conditional update makes rotation atomic: of two concurrent refreshes with one token, only one wins.
        var revoked = await db.RefreshTokens
            .Where(t => t.Id == token.Id && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, now), ct);
        if (revoked == 0)
        {
            // Reuse of an already-revoked token: assume it was stolen and end every session of that user.
            await db.RefreshTokens
                .Where(t => t.UserId == token.UserId && t.RevokedAt == null)
                .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, now), ct);
            await tx.CommitAsync(ct);
            return null;
        }

        var user = await users.FindByIdAsync(token.UserId);
        if (user is null) return null;
        var (result, newId) = await IssueAsync(user, ct);
        await db.RefreshTokens.Where(t => t.Id == token.Id)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.ReplacedById, newId), ct);
        await tx.CommitAsync(ct);
        return result;
    }

    public async Task LogoutAsync(string? refreshToken, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(refreshToken)) return;
        var hash = Hash(refreshToken);
        await db.RefreshTokens
            .Where(t => t.TokenHash == hash && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, DateTime.UtcNow), ct);
    }

    private async Task<(AuthResult Result, int RefreshTokenId)> IssueAsync(AppUser user, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var roles = (await users.GetRolesAsync(user)).Order().ToList();
        var accessExpires = now + AccessTokenLifetime;

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id),
            new(JwtRegisteredClaimNames.Email, user.Email!),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
        };
        claims.AddRange(roles.Select(r => new Claim("role", r)));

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

        var dto = new UserDto(user.Id, user.Email!, user.FullName, null, null, roles);
        return (new AuthResult(new AuthResponse(accessToken, accessExpires, dto), raw, refreshExpires), refresh.Id);
    }

    private static string Hash(string raw) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(raw)));

    private static void ThrowIfFailed(IdentityResult result)
    {
        if (result.Succeeded) return;
        if (result.Errors.Any(e => e.Code is "DuplicateEmail" or "DuplicateUserName"))
            throw new ConflictException("Email already registered.");

        var errors = result.Errors
            .GroupBy(e => e.Code.StartsWith("Password", StringComparison.Ordinal) ? "password"
                : e.Code.Contains("Email") || e.Code.Contains("UserName") ? "email" : "")
            .ToDictionary(g => g.Key, g => g.Select(e => e.Description).ToArray());
        throw new ValidationException(errors);
    }
}
