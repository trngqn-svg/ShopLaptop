using System.ComponentModel.DataAnnotations;

namespace ShopLaptop.Core.Auth;

// Shapes from docs/api/auth.md. Requests are classes, not positional records, so validation keys follow the JSON names.
public sealed class RegisterRequest
{
    [Required, EmailAddress, MaxLength(256)] public string Email { get; init; } = "";
    [Required] public string Password { get; init; } = "";
    [Required, MaxLength(200)] public string FullName { get; init; } = "";
}

public sealed class LoginRequest
{
    [Required] public string Email { get; init; } = "";
    [Required] public string Password { get; init; } = "";
}

public sealed record AuthResponse(string AccessToken, DateTime ExpiresAt, UserDto User);

public sealed record UserDto(string Id, string Email, string FullName, string? PhoneNumber, string? Avatar, IReadOnlyList<string> Roles);
