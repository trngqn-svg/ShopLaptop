using ShopLaptop.Core.Orders;

namespace ShopLaptop.Core.Dashboard;

// Shapes from docs/api/dashboard.md#schemas.
public sealed record DashboardDto(AttentionDto Attention, SalesDto Sales);

public sealed record AttentionDto(
    int PendingOrders, int RecheckRequests, int LowStock, int OutOfStock, IReadOnlyList<StockItemDto> LowestStock);

public sealed record StockItemDto(int ProductId, string Name, string Sku, string? ThumbnailUrl, int Stock);

public sealed record SalesDto(
    DateOnly From, DateOnly To, decimal Revenue, decimal ExpectedRevenue, IReadOnlyDictionary<OrderStatus, int> OrdersByStatus,
    IReadOnlyList<DailySalesDto> Daily, IReadOnlyList<TopProductDto> TopProducts);

public sealed record DailySalesDto(DateOnly Date, decimal Revenue, int OrderCount);

public sealed record TopProductDto(int ProductId, string Name, string? ThumbnailUrl, int UnitsSold);
