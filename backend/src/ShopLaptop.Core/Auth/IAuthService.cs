namespace ShopLaptop.Core.Auth;

// RefreshToken is the raw value for the cookie; only its hash is stored.
public sealed record AuthResult(AuthResponse Response, string RefreshToken, DateTime RefreshTokenExpiresAt);

public interface IAuthService
{
    Task<AuthResult> RegisterAsync(RegisterRequest request, CancellationToken ct);

    /// <exception cref="Exceptions.UnauthorizedException">unknown email, wrong password or locked out</exception>
    Task<AuthResult> LoginAsync(LoginRequest request, CancellationToken ct);

    /// <returns>null when the token is missing, unknown, expired or revoked.</returns>
    Task<AuthResult?> RefreshAsync(string? refreshToken, CancellationToken ct);

    Task LogoutAsync(string? refreshToken, CancellationToken ct);
}
