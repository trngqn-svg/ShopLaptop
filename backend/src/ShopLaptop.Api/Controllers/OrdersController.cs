using Microsoft.AspNetCore.Mvc;

namespace ShopLaptop.Api.Controllers;

// Stub: every action returns 501 until the implementation lands. Contract: docs/api/orders.md.
[ApiController]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    [HttpPost]
    public IActionResult Create() => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpGet]
    public IActionResult List() => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpGet("{id:int}")]
    public IActionResult Get(int id) => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpPost("{id:int}/cancel")]
    public IActionResult Cancel(int id) => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpPut("{id:int}/status")]
    public IActionResult UpdateStatus(int id) => StatusCode(StatusCodes.Status501NotImplemented);
}
