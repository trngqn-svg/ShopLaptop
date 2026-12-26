using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShopLaptop.Core;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Customers;

namespace ShopLaptop.Api.Controllers;

// Contract: docs/api/customers.md.
[ApiController]
[Route("api/customers")]
[Authorize(Roles = Roles.Admin)]
public class CustomersController(ICustomerService service) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<CustomerSummaryDto>> List(
        string? q, bool? hasOrders, string? sort, int page = 1, int pageSize = 20, CancellationToken ct = default)
        => service.ListAsync(new CustomerQuery(page, pageSize, q, hasOrders, sort), ct);

    [HttpGet("{id}")]
    public Task<CustomerDto> Get(string id, CancellationToken ct) => service.GetAsync(id, ct);
}
