using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ShopLaptop.Core;
using ShopLaptop.Core.Auth;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Infrastructure.Identity;

namespace ShopLaptop.Infrastructure.Auth;

// Contract: docs/api/auth.md.
public sealed class AuthService(AppDbContext db, UserManager<AppUser> users, SessionIssuer sessions) : IAuthService
{
    private const string InvalidCredentials = "Invalid email or password.";

    public async Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var fullName = request.FullName.Trim();
        var user = new AppUser { UserName = request.Email, Email = request.Email, FullName = fullName, CreatedAt = DateTime.UtcNow };

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        ThrowIfFailed(await users.CreateAsync(user, request.Password));
        ThrowIfFailed(await users.AddToRoleAsync(user, Roles.Customer));
        var (result, _) = await sessions.IssueAsync(user, ct);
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
        return (await sessions.IssueAsync(user, ct)).Result;
    }

    public async Task<AuthResult?> RefreshAsync(string? refreshToken, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(refreshToken)) return null;
        var now = DateTime.UtcNow;
        var hash = SessionIssuer.Hash(refreshToken);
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
            await sessions.RevokeAllAsync(token.UserId, ct);
            await tx.CommitAsync(ct);
            return null;
        }

        var user = await users.FindByIdAsync(token.UserId);
        if (user is null) return null;
        var (result, newId) = await sessions.IssueAsync(user, ct);
        await db.RefreshTokens.Where(t => t.Id == token.Id)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.ReplacedById, newId), ct);
        await tx.CommitAsync(ct);
        return result;
    }

    public async Task LogoutAsync(string? refreshToken, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(refreshToken)) return;
        var hash = SessionIssuer.Hash(refreshToken);
        await db.RefreshTokens
            .Where(t => t.TokenHash == hash && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, DateTime.UtcNow), ct);
    }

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
