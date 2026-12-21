using Microsoft.AspNetCore.Mvc;

namespace ShopLaptop.Api.Controllers;

// Stub: every action returns 501 until the auth implementation lands. Contract: docs/api/auth.md.
[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    [HttpPost("register")]
    public IActionResult Register() => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpPost("login")]
    public IActionResult Login() => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpPost("refresh")]
    public IActionResult Refresh() => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpPost("logout")]
    public IActionResult Logout() => StatusCode(StatusCodes.Status501NotImplemented);
}
