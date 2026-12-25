using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Favorites;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/favorites.md. Every operation needs a logged-in user.
[ApiController]
[Route("api/favorites")]
[Authorize]
public class FavoritesController(IFavoriteService service) : ControllerBase
{
    private string UserId => User.FindFirstValue("sub")!;

    [HttpGet]
    public Task<PagedResult<ProductSummaryDto>> List(int page = 1, int pageSize = 20, CancellationToken ct = default)
        => service.ListAsync(UserId, new PageQuery(page, pageSize), ct);

    [HttpPut("{productId:int}")]
    public async Task<IActionResult> Add(int productId, CancellationToken ct)
    {
        await service.AddAsync(UserId, productId, ct);
        return NoContent();
    }

    [HttpDelete("{productId:int}")]
    public async Task<IActionResult> Remove(int productId, CancellationToken ct)
    {
        await service.RemoveAsync(UserId, productId, ct);
        return NoContent();
    }
}
