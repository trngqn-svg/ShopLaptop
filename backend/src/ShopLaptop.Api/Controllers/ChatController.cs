using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;
using ShopLaptop.Core.Chat;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/chat.md. Public; a valid token only raises the daily limit.
[ApiController]
[Route("api/chat")]
public class ChatController(IChatService service) : ControllerBase
{
    [HttpPost]
    public Task<ChatReplyDto> Send(ChatRequest request, CancellationToken ct)
        => service.SendAsync(request, new ChatCaller(
            User.FindFirstValue("sub"), HttpContext.Connection.RemoteIpAddress?.ToString(), User.IsInRole(Roles.Admin)), ct);

    [HttpPut("answers/{answerId:guid}/products/{productId:int}/click")]
    public async Task<IActionResult> RecordClick(Guid answerId, int productId, CancellationToken ct)
    {
        await service.RecordClickAsync(answerId, productId, ct);
        return NoContent();
    }
}
