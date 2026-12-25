using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core.Auth;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/profile.md. Every operation acts on the user in the token.
[ApiController]
[Route("api/profile")]
[Authorize]
public class ProfileController(IProfileService service) : ControllerBase
{
    private string UserId => User.FindFirstValue("sub")!;

    [HttpPut]
    public Task<UserDto> Update(UpdateProfileRequest request, CancellationToken ct) => service.UpdateAsync(UserId, request, ct);

    [HttpPut("avatar")]
    public Task<UserDto> SetAvatar(SetAvatarRequest request, CancellationToken ct) => service.SetAvatarAsync(UserId, request, ct);

    [HttpDelete("avatar")]
    public async Task<IActionResult> DeleteAvatar(CancellationToken ct)
    {
        await service.DeleteAvatarAsync(UserId, ct);
        return NoContent();
    }

    [HttpPut("password")]
    public async Task<AuthResponse> ChangePassword(ChangePasswordRequest request, CancellationToken ct)
    {
        var result = await service.ChangePasswordAsync(UserId, request, ct);
        AuthController.SetCookie(Response, result);
        return result.Response;
    }
}
