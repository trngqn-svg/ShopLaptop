using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ShopLaptop.Core.Auth;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Infrastructure.Data;
using ShopLaptop.Infrastructure.Identity;

namespace ShopLaptop.Infrastructure.Auth;

// Contract: docs/api/profile.md.
public sealed class ProfileService(AppDbContext db, UserManager<AppUser> users, SessionIssuer sessions) : IProfileService
{
    public async Task<UserDto> UpdateAsync(string userId, UpdateProfileRequest request, CancellationToken ct)
    {
        var phone = PhoneNumber.Normalize(request.PhoneNumber);
        if (phone is null && !string.IsNullOrWhiteSpace(request.PhoneNumber)) throw Invalid("phoneNumber", PhoneNumber.Rule);

        var fullName = request.FullName.Trim();
        await db.Users.Where(u => u.Id == userId)
            .ExecuteUpdateAsync(s => s.SetProperty(u => u.FullName, fullName).SetProperty(u => u.PhoneNumber, phone), ct);
        return await sessions.ToDtoAsync(await FindAsync(userId), ct);
    }

    public async Task<UserDto> SetAvatarAsync(string userId, SetAvatarRequest request, CancellationToken ct)
    {
        var image = UserAvatar.FromDataUrl(request.Image)
            ?? throw Invalid("image", $"The picture must be a JPEG of at most {UserAvatar.MaxBytes / 1024} KB.");
        var user = await FindAsync(userId);
        await db.Database.ExecuteSqlAsync(
            $"""INSERT INTO "UserAvatars" ("UserId", "Image") VALUES ({userId}, {image}) ON CONFLICT ("UserId") DO UPDATE SET "Image" = EXCLUDED."Image" """, ct);
        return await sessions.ToDtoAsync(user, ct);
    }

    public async Task DeleteAvatarAsync(string userId, CancellationToken ct)
    {
        await FindAsync(userId);
        await db.UserAvatars.Where(a => a.UserId == userId).ExecuteDeleteAsync(ct);
    }

    public async Task<AuthResult> ChangePasswordAsync(string userId, ChangePasswordRequest request, CancellationToken ct)
    {
        var user = await FindAsync(userId);
        // Wrong tries count towards the login lockout, so a stolen access token cannot be used to guess the password.
        var locked = await users.IsLockedOutAsync(user);
        if (locked || !await users.CheckPasswordAsync(user, request.CurrentPassword))
        {
            if (!locked) await users.AccessFailedAsync(user);
            throw Invalid("currentPassword", "Current password is incorrect.");
        }

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var changed = await users.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!changed.Succeeded) throw Invalid("newPassword", [.. changed.Errors.Select(e => e.Description)]);
        await users.ResetAccessFailedCountAsync(user);
        await sessions.RevokeAllAsync(userId, ct);
        var (result, _) = await sessions.IssueAsync(user, ct);
        await tx.CommitAsync(ct);
        return result;
    }

    private async Task<AppUser> FindAsync(string userId)
        => await users.FindByIdAsync(userId) ?? throw new UnauthorizedException("This account no longer exists.");

    private static ValidationException Invalid(string field, params string[] messages)
        => new(new Dictionary<string, string[]> { [field] = messages });
}
