using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Common;

namespace ShopLaptop.Core.Favorites;

// docs/api/favorites.md.
public interface IFavoriteService
{
    Task<PagedResult<ProductSummaryDto>> ListAsync(string userId, PageQuery page, CancellationToken ct);
    Task AddAsync(string userId, int productId, CancellationToken ct);
    Task RemoveAsync(string userId, int productId, CancellationToken ct);
}
