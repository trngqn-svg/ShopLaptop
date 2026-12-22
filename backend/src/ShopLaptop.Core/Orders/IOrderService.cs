using ShopLaptop.Core.Common;

namespace ShopLaptop.Core.Orders;

// docs/api/orders.md. userId is the caller; asAdmin lets them read any order.
public interface IOrderService
{
    Task<OrderDto> CreateAsync(string userId, CreateOrderRequest request, CancellationToken ct);
    Task<PagedResult<OrderSummaryDto>> ListAsync(string userId, OrderQuery query, CancellationToken ct);
    Task<OrderDto> GetAsync(int id, string userId, bool asAdmin, CancellationToken ct);
    Task<OrderDto> CancelAsync(int id, string userId, CancellationToken ct);
    Task<OrderDto> UpdateStatusAsync(int id, UpdateOrderStatusRequest request, CancellationToken ct);
}
