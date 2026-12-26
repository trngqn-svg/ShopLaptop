using Microsoft.AspNetCore.Mvc;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/dashboard.md.
[ApiController]
[Route("api/dashboard")]
public class DashboardController : ControllerBase
{
    [HttpGet]
    public IActionResult Get() => StatusCode(StatusCodes.Status501NotImplemented);
}
