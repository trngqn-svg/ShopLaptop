using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/reviews.md.
[ApiController]
public class ReviewsController : ControllerBase
{
    private const string ProductReviews = "api/products/{productId:int}/reviews";

    [HttpGet(ProductReviews)]
    public IActionResult List(int productId) => StatusCode(501);

    [HttpGet(ProductReviews + "/mine")]
    [Authorize]
    public IActionResult GetMine(int productId) => StatusCode(501);

    [HttpPut(ProductReviews + "/mine")]
    [Authorize]
    public IActionResult SaveMine(int productId) => StatusCode(501);

    [HttpDelete(ProductReviews + "/mine")]
    [Authorize]
    public IActionResult DeleteMine(int productId) => StatusCode(501);

    [HttpPost(ProductReviews + "/mine/recheck")]
    [Authorize]
    public IActionResult RequestRecheck(int productId) => StatusCode(501);

    [HttpGet("api/reviews")]
    [Authorize(Roles = Roles.Admin)]
    public IActionResult ListAll() => StatusCode(501);

    [HttpPut("api/reviews/{id:int}/visibility")]
    [Authorize(Roles = Roles.Admin)]
    public IActionResult SetVisibility(int id) => StatusCode(501);

    [HttpGet("api/reviews/{id:int}/moderation-history")]
    [Authorize(Roles = Roles.Admin)]
    public IActionResult History(int id) => StatusCode(501);
}
