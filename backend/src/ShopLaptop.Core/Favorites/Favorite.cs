using ShopLaptop.Core.Catalog;

namespace ShopLaptop.Core.Favorites;

// docs/domain-model.md#entities. The key is (UserId, ProductId), so a product is saved at most once per user.
public class Favorite
{
    public string UserId { get; set; } = "";
    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
}
