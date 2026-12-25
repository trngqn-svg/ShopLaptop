using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Reviews;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/reviews.md.
[ApiController]
public class ReviewsController(IReviewService service) : ControllerBase
{
    private const string ProductReviews = "api/products/{productId:int}/reviews";

    private string UserId => User.FindFirstValue("sub")!;
    private bool IsAdmin => User.IsInRole(Roles.Admin);

    [HttpGet(ProductReviews)]
    public Task<ReviewListDto> List(
        int productId, [FromQuery] int[] rating, string? sort, int page = 1, int pageSize = 20, CancellationToken ct = default)
        => service.ListAsync(productId, new ReviewQuery(page, pageSize, rating, sort), IsAdmin, ct);

    [HttpGet(ProductReviews + "/mine")]
    [Authorize]
    public Task<MyReviewDto> GetMine(int productId, CancellationToken ct) => service.GetMineAsync(productId, UserId, IsAdmin, ct);

    [HttpPut(ProductReviews + "/mine")]
    [Authorize]
    public async Task<ActionResult<ModeratedReviewDto>> SaveMine(int productId, SaveReviewRequest request, CancellationToken ct)
    {
        var (review, created) = await service.SaveMineAsync(productId, UserId, IsAdmin, request, ct);
        return created ? CreatedAtAction(nameof(GetMine), new { productId }, review) : review;
    }

    [HttpDelete(ProductReviews + "/mine")]
    [Authorize]
    public async Task<IActionResult> DeleteMine(int productId, CancellationToken ct)
    {
        await service.DeleteMineAsync(productId, UserId, IsAdmin, ct);
        return NoContent();
    }

    [HttpPost(ProductReviews + "/mine/recheck")]
    [Authorize]
    public Task<ModeratedReviewDto> RequestRecheck(int productId, CancellationToken ct)
        => service.RequestRecheckAsync(productId, UserId, IsAdmin, ct);

    [HttpGet("api/reviews")]
    [Authorize(Roles = Roles.Admin)]
    public Task<PagedResult<ModeratedReviewDto>> ListAll(
        int? productId, bool? isHidden, bool recheckRequested = false, int page = 1, int pageSize = 20, CancellationToken ct = default)
        => service.ListAllAsync(new AllReviewsQuery(page, pageSize, productId, isHidden, recheckRequested), ct);

    [HttpPut("api/reviews/{id:int}/visibility")]
    [Authorize(Roles = Roles.Admin)]
    public Task<ModeratedReviewDto> SetVisibility(int id, SetReviewVisibilityRequest request, CancellationToken ct)
        => service.SetVisibilityAsync(id, UserId, request, ct);

    [HttpGet("api/reviews/{id:int}/moderation-history")]
    [Authorize(Roles = Roles.Admin)]
    public Task<PagedResult<ModerationEntryDto>> History(int id, int page = 1, int pageSize = 20, CancellationToken ct = default)
        => service.HistoryAsync(id, new PageQuery(page, pageSize), ct);
}
