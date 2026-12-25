using Microsoft.AspNetCore.Mvc;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/profile.md. Stub: every operation returns 501 until it is implemented.
[Route("api/profile")]
public class ProfileController : ControllerBase
{
    [HttpPut]
    [HttpPut("avatar")]
    [HttpDelete("avatar")]
    [HttpPut("password")]
    public IActionResult NotImplementedYet() => StatusCode(StatusCodes.Status501NotImplemented);
}
