namespace ShopLaptop.Core.Auth;

// Only the SHA-256 hash of the raw token is stored. See docs/domain-model.md.
public class RefreshToken
{
    public int Id { get; set; }
    public string UserId { get; set; } = "";
    public string TokenHash { get; set; } = "";
    public DateTime CreatedAt { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public int? ReplacedById { get; set; }
}
