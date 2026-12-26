using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;
using ShopLaptop.Core.Dashboard;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/dashboard.md.
[ApiController]
[Route("api/dashboard")]
[Authorize(Roles = Roles.Admin)]
public class DashboardController(IDashboardService service) : ControllerBase
{
    [HttpGet]
    public Task<DashboardDto> Get(int days = 30, CancellationToken ct = default) => service.GetAsync(days, ct);
}
