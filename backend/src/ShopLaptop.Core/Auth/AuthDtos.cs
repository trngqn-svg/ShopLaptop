namespace ShopLaptop.Core.Auth;

// Shapes from docs/api/auth.md.
public sealed record RegisterRequest(string Email, string Password, string FullName);

public sealed record LoginRequest(string Email, string Password);

public sealed record AuthResponse(string AccessToken, DateTime ExpiresAt, UserDto User);

public sealed record UserDto(string Id, string Email, string FullName, IReadOnlyList<string> Roles);
