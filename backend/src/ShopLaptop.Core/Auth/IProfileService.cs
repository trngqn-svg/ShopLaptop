namespace ShopLaptop.Core.Auth;

// docs/api/profile.md. Every method throws UnauthorizedException when the user no longer exists.
public interface IProfileService
{
    Task<UserDto> UpdateAsync(string userId, UpdateProfileRequest request, CancellationToken ct);
    Task<UserDto> SetAvatarAsync(string userId, SetAvatarRequest request, CancellationToken ct);
    Task DeleteAvatarAsync(string userId, CancellationToken ct);

    /// <summary>Also revokes every refresh token of the user and starts a new session.</summary>
    Task<AuthResult> ChangePasswordAsync(string userId, ChangePasswordRequest request, CancellationToken ct);
}
