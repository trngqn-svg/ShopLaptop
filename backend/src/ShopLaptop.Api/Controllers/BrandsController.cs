using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Common;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/brands.md.
[ApiController]
[Route("api/brands")]
public class BrandsController(INamedEntityService<BrandDto> service) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<BrandDto>> List(int page = 1, int pageSize = 20, CancellationToken ct = default)
        => service.ListAsync(new PageQuery(page, pageSize), ct);

    [HttpGet("{id:int}")]
    public Task<BrandDto> Get(int id, CancellationToken ct) => service.GetAsync(id, ct);

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<BrandDto>> Create(BrandRequest request, CancellationToken ct)
    {
        var dto = await service.CreateAsync(request.Name, ct);
        return CreatedAtAction(nameof(Get), new { id = dto.Id }, dto);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public Task<BrandDto> Update(int id, BrandRequest request, CancellationToken ct) => service.UpdateAsync(id, request.Name, ct);

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }
}
