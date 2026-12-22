using Microsoft.AspNetCore.Mvc;

namespace ShopLaptop.Api.Controllers;

// Stub: every action returns 501 until the implementation lands. Contract: docs/api/products.md.
[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    [HttpGet]
    public IActionResult List() => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpGet("{id:int}")]
    public IActionResult Get(int id) => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpGet("by-slug/{slug}")]
    public IActionResult GetBySlug(string slug) => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpPost]
    public IActionResult Create() => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpPut("{id:int}")]
    public IActionResult Update(int id) => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpPut("{id:int}/stock")]
    public IActionResult UpdateStock(int id) => StatusCode(StatusCodes.Status501NotImplemented);

    [HttpDelete("{id:int}")]
    public IActionResult Delete(int id) => StatusCode(StatusCodes.Status501NotImplemented);
}
