using System.ComponentModel.DataAnnotations;

namespace ShopLaptop.Core.Auth;

// Shapes from docs/api/profile.md.
public sealed class UpdateProfileRequest
{
    [Required, MaxLength(200)] public string FullName { get; init; } = "";
    public string? PhoneNumber { get; init; }
}

public sealed class SetAvatarRequest
{
    [Required] public string Image { get; init; } = "";
}

public sealed class ChangePasswordRequest
{
    [Required] public string CurrentPassword { get; init; } = "";
    [Required] public string NewPassword { get; init; } = "";
}
