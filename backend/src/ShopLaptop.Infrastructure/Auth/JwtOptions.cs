namespace ShopLaptop.Infrastructure.Auth;

// Bound from config section "Jwt" (Jwt__Key etc. in .env).
public sealed class JwtOptions
{
    public string Key { get; init; } = "";
    public string Issuer { get; init; } = "";
    public string Audience { get; init; } = "";
}
