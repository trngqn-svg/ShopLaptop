using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core.Chat;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/chat.md.
[ApiController]
[Route("api/chat")]
public class ChatController : ControllerBase
{
    [HttpPost]
    public ActionResult<ChatReplyDto> Send(ChatRequest request) => StatusCode(StatusCodes.Status501NotImplemented);
}
