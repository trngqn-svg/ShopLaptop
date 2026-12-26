using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;
using ShopLaptop.Core.AiInsights;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/ai-insights.md.
[ApiController]
[Route("api/ai-insights")]
[Authorize(Roles = Roles.Admin)]
public class AiInsightsController(IAiInsightsService service) : ControllerBase
{
    [HttpGet]
    public Task<AiInsightsDto> Get(int days = 30, CancellationToken ct = default) => service.GetAsync(days, ct);
}
