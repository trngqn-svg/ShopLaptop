using ShopLaptop.Core.Common;

namespace ShopLaptop.Core.Customers;

// docs/api/customers.md
public interface ICustomerService
{
    Task<PagedResult<CustomerSummaryDto>> ListAsync(CustomerQuery query, CancellationToken ct);

    /// <exception cref="Exceptions.NotFoundException">no such account, or it is an Admin</exception>
    Task<CustomerDto> GetAsync(string id, CancellationToken ct);
}
