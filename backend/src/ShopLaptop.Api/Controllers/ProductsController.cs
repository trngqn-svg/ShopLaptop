using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Common;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/products.md.
[ApiController]
[Route("api/products")]
public class ProductsController(IProductService service) : ControllerBase
{
    private bool IsAdmin => User.IsInRole(Roles.Admin);

    [HttpGet]
    public async Task<ActionResult<PagedResult<ProductSummaryDto>>> List(
        [FromQuery] string? q, [FromQuery] int[] brandId, [FromQuery] int[] categoryId,
        [FromQuery] decimal? minPrice, [FromQuery] decimal? maxPrice, [FromQuery] string? cpu,
        [FromQuery] string?[] gpu, [FromQuery] int[] ramGb, [FromQuery] int[] storageGb, [FromQuery] string? sort,
        int page = 1, int pageSize = 20, bool includeInactive = false, bool onSale = false, CancellationToken ct = default)
    {
        if (includeInactive && User.Identity?.IsAuthenticated != true) return Challenge();
        if (includeInactive && !IsAdmin) return Forbid();
        return await service.ListAsync(new ProductQuery(page, pageSize, q, brandId, categoryId, minPrice, maxPrice, cpu,
            gpu, ramGb, storageGb, sort, includeInactive, onSale), ct);
    }

    [HttpGet("{id:int}")]
    public Task<ProductDto> Get(int id, CancellationToken ct) => service.GetAsync(id, IsAdmin, ct);

    [HttpGet("by-slug/{slug}")]
    public Task<ProductDto> GetBySlug(string slug, CancellationToken ct) => service.GetBySlugAsync(slug, IsAdmin, ct);

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<ProductDto>> Create(ProductRequest request, CancellationToken ct)
    {
        var dto = await service.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = dto.Id }, dto);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public Task<ProductDto> Update(int id, ProductRequest request, CancellationToken ct) => service.UpdateAsync(id, request, ct);

    [HttpPut("{id:int}/stock")]
    [Authorize(Roles = Roles.Admin)]
    public Task<ProductDto> UpdateStock(int id, UpdateStockRequest request, CancellationToken ct) => service.UpdateStockAsync(id, request, ct);

    [HttpPut("{id:int}/sale")]
    [Authorize(Roles = Roles.Admin)]
    public Task<ProductDto> UpdateSale(int id, UpdateSaleRequest request, CancellationToken ct) => service.UpdateSaleAsync(id, request, ct);

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}
