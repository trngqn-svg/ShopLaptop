using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Promotions;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/promotions.md. Admins manage codes; any logged-in user can preview one.
[ApiController]
[Route("api/promotions")]
[Authorize]
public class PromotionsController(IPromotionService service) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = Roles.Admin)]
    public Task<PagedResult<PromotionDto>> List(
        string? q, string? status, int page = 1, int pageSize = 20, CancellationToken ct = default)
        => service.ListAsync(new PromotionQuery(page, pageSize, q, status), ct);

    [HttpGet("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public Task<PromotionDto> Get(int id, CancellationToken ct) => service.GetAsync(id, ct);

    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<PromotionDto>> Create(CreatePromotionRequest request, CancellationToken ct)
    {
        var dto = await service.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = dto.Id }, dto);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public Task<PromotionDto> Update(int id, UpdatePromotionRequest request, CancellationToken ct) => service.UpdateAsync(id, request, ct);

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        await service.DeleteAsync(id, ct);
        return NoContent();
    }

    [HttpPost("preview")]
    public Task<PromotionPreviewDto> Preview(PreviewPromotionRequest request, CancellationToken ct)
        => service.PreviewAsync(User.FindFirstValue("sub")!, request, ct);
}
