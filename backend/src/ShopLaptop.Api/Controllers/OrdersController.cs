using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Orders;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/orders.md. Every operation needs a logged-in user.
[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController(IOrderService service) : ControllerBase
{
    private string UserId => User.FindFirstValue("sub")!;
    private bool IsAdmin => User.IsInRole(Roles.Admin);

    [HttpPost]
    public async Task<ActionResult<OrderDto>> Create(CreateOrderRequest request, CancellationToken ct)
    {
        var dto = await service.CreateAsync(UserId, IsAdmin, request, ct);
        return CreatedAtAction(nameof(Get), new { id = dto.Id }, dto);
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<OrderSummaryDto>>> List(
        string? status, int page = 1, int pageSize = 20, bool all = false, string? userId = null, CancellationToken ct = default)
    {
        if (all && !IsAdmin) return Forbid();
        return await service.ListAsync(UserId, new OrderQuery(page, pageSize, status, all, userId), ct);
    }

    [HttpGet("{id:int}")]
    public Task<OrderDto> Get(int id, CancellationToken ct) => service.GetAsync(id, UserId, IsAdmin, ct);

    [HttpPost("{id:int}/cancel")]
    public Task<OrderDto> Cancel(int id, CancellationToken ct) => service.CancelAsync(id, UserId, IsAdmin, ct);

    [HttpPut("{id:int}/status")]
    [Authorize(Roles = Roles.Admin)]
    public Task<OrderDto> UpdateStatus(int id, UpdateOrderStatusRequest request, CancellationToken ct)
        => service.UpdateStatusAsync(id, UserId, request, ct);
}
