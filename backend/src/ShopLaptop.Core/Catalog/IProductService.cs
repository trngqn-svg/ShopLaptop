using ShopLaptop.Core.Common;

namespace ShopLaptop.Core.Catalog;

// docs/api/products.md. `asAdmin` lets the caller see inactive products.
public interface IProductService
{
    Task<PagedResult<ProductSummaryDto>> ListAsync(ProductQuery query, CancellationToken ct);
    Task<ProductDto> GetAsync(int id, bool asAdmin, CancellationToken ct);
    Task<ProductDto> GetBySlugAsync(string slug, bool asAdmin, CancellationToken ct);
    Task<ProductDto> CreateAsync(ProductRequest request, CancellationToken ct);
    Task<ProductDto> UpdateAsync(int id, ProductRequest request, CancellationToken ct);
    Task<ProductDto> UpdateStockAsync(int id, UpdateStockRequest request, CancellationToken ct);
    Task<ProductDto> UpdateSaleAsync(int id, UpdateSaleRequest request, CancellationToken ct);
    Task DeleteAsync(int id, CancellationToken ct);
}
