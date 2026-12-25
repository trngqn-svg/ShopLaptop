using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core.Auth;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/auth.md. The controller only moves the refresh token between the cookie and the service.
[ApiController]
[Route("api/auth")]
public class AuthController(IAuthService auth) : ControllerBase
{
    private const string CookieName = "refreshToken";
    private const string CookiePath = "/api/auth";

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request, CancellationToken ct)
        => Issue(await auth.RegisterAsync(request, ct));

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request, CancellationToken ct)
        => Issue(await auth.LoginAsync(request, ct));

    [HttpPost("refresh")]
    public async Task<ActionResult<AuthResponse>> Refresh(CancellationToken ct)
    {
        var result = await auth.RefreshAsync(Request.Cookies[CookieName], ct);
        if (result is null)
        {
            ClearCookie();
            return Problem(statusCode: StatusCodes.Status401Unauthorized, title: "Invalid refresh token.");
        }
        return Issue(result);
    }

    [HttpPost("logout")]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        await auth.LogoutAsync(Request.Cookies[CookieName], ct);
        ClearCookie();
        return NoContent();
    }

    private ActionResult<AuthResponse> Issue(AuthResult result)
    {
        SetCookie(Response, result);
        return Ok(result.Response);
    }

    internal static void SetCookie(HttpResponse response, AuthResult result)
        => response.Cookies.Append(CookieName, result.RefreshToken, CookieOptions(result.RefreshTokenExpiresAt));

    private void ClearCookie() => Response.Cookies.Delete(CookieName, CookieOptions(null));

    private static CookieOptions CookieOptions(DateTime? expires) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Strict,
        Path = CookiePath,
        Expires = expires,
    };
}
