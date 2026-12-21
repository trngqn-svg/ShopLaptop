using ShopLaptop.Core.Common;

namespace ShopLaptop.Core.Catalog;

// One service shape for brands and categories. TDto is BrandDto or CategoryDto.
public interface INamedEntityService<TDto>
{
    Task<PagedResult<TDto>> ListAsync(PageQuery query, CancellationToken ct);
    Task<TDto> GetAsync(int id, CancellationToken ct);
    Task<TDto> CreateAsync(string? name, CancellationToken ct);
    Task<TDto> UpdateAsync(int id, string? name, CancellationToken ct);
    Task DeleteAsync(int id, CancellationToken ct);
}
