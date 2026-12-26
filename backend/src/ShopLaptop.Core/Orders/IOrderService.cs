using ShopLaptop.Core.Common;

namespace ShopLaptop.Core.Orders;

// docs/api/orders.md. userId is the caller. asAdmin: they are an Admin, so they can read any order and see who changed its status.
public interface IOrderService
{
    Task<OrderDto> CreateAsync(string userId, bool asAdmin, CreateOrderRequest request, CancellationToken ct);
    Task<PagedResult<OrderSummaryDto>> ListAsync(string userId, OrderQuery query, CancellationToken ct);
    Task<OrderDto> GetAsync(int id, string userId, bool asAdmin, CancellationToken ct);
    Task<OrderDto> CancelAsync(int id, string userId, bool asAdmin, CancellationToken ct);
    Task<OrderDto> UpdateStatusAsync(int id, string adminId, UpdateOrderStatusRequest request, CancellationToken ct);
}
