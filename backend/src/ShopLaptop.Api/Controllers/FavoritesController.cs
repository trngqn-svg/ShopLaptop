using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/favorites.md. Every operation needs a logged-in user.
[ApiController]
[Route("api/favorites")]
[Authorize]
public class FavoritesController : ControllerBase
{
    [HttpGet]
    public IActionResult List() => StatusCode(501);

    [HttpPut("{productId:int}")]
    public IActionResult Add(int productId) => StatusCode(501);

    [HttpDelete("{productId:int}")]
    public IActionResult Remove(int productId) => StatusCode(501);
}
