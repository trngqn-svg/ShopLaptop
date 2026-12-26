using Microsoft.EntityFrameworkCore;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Core.Orders;
using ShopLaptop.Core.Promotions;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Infrastructure.Orders;

// docs/api/orders.md. Stock and status changes use conditional UPDATEs inside a transaction, so concurrent
// requests can neither oversell nor apply the same transition twice.
public sealed class OrderService(AppDbContext db) : IOrderService
{
    private const string NotPending = "Only pending orders can be cancelled.";
    private const string InvalidTransition = "Invalid status transition.";

    public async Task<OrderDto> CreateAsync(string userId, bool asAdmin, CreateOrderRequest request, CancellationToken ct)
    {
        var errors = new Dictionary<string, string[]>();
        var clean = OrderRules.Normalize(request, errors);
        if (clean is null) throw new ValidationException(errors);

        var now = DateTime.UtcNow;
        var items = await db.PriceItemsAsync(clean.Lines, now, ct);
        var subtotal = items.Subtotal();

        // Any exception below disposes tx, which rolls everything back.
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var promotion = string.IsNullOrWhiteSpace(request.PromotionCode)
            ? null : await UsePromotionAsync(request.PromotionCode, userId, subtotal, now, ct);
        var discount = promotion is null ? 0 : PromotionRules.Discount(promotion, subtotal);
        var total = subtotal - discount;
        if (request.ExpectedTotal is { } expected && expected != total) throw new PricesChangedException(total);

        var shortIds = new List<int>();
        // Lock rows in id order so two orders never deadlock; the WHERE re-check makes the decrement atomic.
        foreach (var line in clean.Lines.OrderBy(l => l.ProductId))
        {
            var updated = await db.Products
                .Where(p => p.Id == line.ProductId && p.Stock >= line.Quantity)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.Stock, p => p.Stock - line.Quantity), ct);
            if (updated == 0) shortIds.Add(line.ProductId);
        }
        if (shortIds.Count > 0) throw new InsufficientStockException(shortIds);

        var order = new Order
        {
            UserId = userId,
            ShippingName = clean.ShippingName,
            ShippingPhone = clean.ShippingPhone,
            ShippingAddress = clean.ShippingAddress,
            PromotionId = promotion?.Id,
            PromotionCode = promotion?.Code,
            Discount = discount,
            Total = total,
            CreatedAt = now,
            Items = items,
            StatusHistory = [new OrderStatusChange { Status = OrderStatus.Pending, ActorId = userId, ChangedAt = now }],
        };
        db.Orders.Add(order);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return await GetAsync(order.Id, userId, asAdmin, ct);
    }

    // Locks the code until the order is saved, so its limits hold for orders placed at the same time.
    // Always lock the promotion before products, here and when cancelling, so the two never deadlock.
    // shortcut: orders with the same code wait for each other, lock later if one code gets many orders per second.
    private async Task<Promotion> UsePromotionAsync(string requestedCode, string userId, decimal subtotal, DateTime now, CancellationToken ct)
    {
        var code = PromotionRules.NormalizeCode(requestedCode);
        var promotion = await db.Promotions
            .FromSql($"SELECT * FROM \"Promotions\" WHERE \"Code\" = {code} FOR UPDATE").SingleOrDefaultAsync(ct);
        await db.EnsureUsableAsync(promotion, userId, subtotal, now, ct);
        promotion!.UsedCount++; // saved with the order
        return promotion;
    }

    public async Task<PagedResult<OrderSummaryDto>> ListAsync(string userId, OrderQuery q, CancellationToken ct)
    {
        new PageQuery(q.Page, q.PageSize).EnsureValid();
        OrderStatus? status = q.Status is null ? null : OrderRules.ParseStatus(q.Status);
        if (q.UserId is not null && !q.All)
            throw new ValidationException(new Dictionary<string, string[]> { ["userId"] = ["userId needs all=true."] });

        var orders = db.Orders.AsNoTracking();
        if (!q.All) orders = orders.Where(o => o.UserId == userId);
        else if (q.UserId is not null) orders = orders.Where(o => o.UserId == q.UserId);
        if (status is not null) orders = orders.Where(o => o.Status == status);

        var total = await orders.CountAsync(ct);
        var items = await orders
            .OrderByDescending(o => o.CreatedAt).ThenByDescending(o => o.Id)
            .Skip((q.Page - 1) * q.PageSize).Take(q.PageSize)
            .Join(db.Users, o => o.UserId, u => u.Id, (o, u) => new OrderSummaryDto(
                o.Id, o.UserId, u.Email!, o.Status, o.Total, o.Items.Sum(i => i.Quantity), o.CreatedAt))
            .ToListAsync(ct);
        return new PagedResult<OrderSummaryDto>(items, q.Page, q.PageSize, total);
    }

    public async Task<OrderDto> GetAsync(int id, string userId, bool asAdmin, CancellationToken ct)
        => await db.Orders.AsNoTracking()
               .Where(o => o.Id == id && (asAdmin || o.UserId == userId))
               .Join(db.Users, o => o.UserId, u => u.Id, (o, u) => new OrderDto(
                   o.Id, o.UserId, u.Email!, o.Status, o.ShippingName, o.ShippingPhone, o.ShippingAddress,
                   o.Total + o.Discount, o.PromotionCode, o.Discount, o.Total, o.CreatedAt,
                   o.Items.OrderBy(i => i.Id)
                       .Select(i => new OrderItemDto(i.ProductId, i.ProductName, i.UnitPrice, i.Quantity, i.UnitPrice * i.Quantity))
                       .ToList(),
                   o.StatusHistory.OrderBy(h => h.Id)
                       .Select(h => new OrderStatusChangeDto(h.Status, h.ChangedAt, h.ActorId == o.UserId,
                           asAdmin ? db.Users.Where(a => a.Id == h.ActorId).Select(a => a.FullName).First() : null))
                       .ToList()))
               .SingleOrDefaultAsync(ct)
           ?? throw NotFound();

    public async Task<OrderDto> CancelAsync(int id, string userId, bool asAdmin, CancellationToken ct)
    {
        var current = await StatusOfAsync(db.Orders.Where(o => o.Id == id && o.UserId == userId), ct);
        if (current != OrderStatus.Pending) throw new ConflictException(NotPending);
        await MoveAsync(id, OrderStatus.Pending, OrderStatus.Cancelled, userId, NotPending, ct);
        return await GetAsync(id, userId, asAdmin, ct);
    }

    public async Task<OrderDto> UpdateStatusAsync(int id, string adminId, UpdateOrderStatusRequest request, CancellationToken ct)
    {
        var to = OrderRules.ParseStatus(request.Status);
        var current = await StatusOfAsync(db.Orders.Where(o => o.Id == id), ct);
        if (!OrderRules.CanMove(current, to)) throw new ConflictException(InvalidTransition);
        await MoveAsync(id, current, to, adminId, InvalidTransition, ct);
        return await GetAsync(id, adminId, asAdmin: true, ct);
    }

    private static async Task<OrderStatus> StatusOfAsync(IQueryable<Order> order, CancellationToken ct)
        => await order.Select(o => (OrderStatus?)o.Status).SingleOrDefaultAsync(ct) ?? throw NotFound();

    // Changes the status only if it is still `from`, so a concurrent change makes this one fail with 409.
    // Moving to Cancelled returns every item's quantity to stock and the use of a promotion code in the same transaction.
    private async Task MoveAsync(int id, OrderStatus from, OrderStatus to, string actorId, string conflictTitle, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var moved = await db.Orders.Where(o => o.Id == id && o.Status == from)
            .ExecuteUpdateAsync(s => s.SetProperty(o => o.Status, to), ct);
        if (moved == 0) throw new ConflictException(conflictTitle);
        db.OrderStatusChanges.Add(new OrderStatusChange { OrderId = id, Status = to, ActorId = actorId, ChangedAt = DateTime.UtcNow });
        await db.SaveChangesAsync(ct);

        if (to == OrderStatus.Cancelled)
        {
            await db.Promotions.Where(p => db.Orders.Any(o => o.Id == id && o.PromotionId == p.Id))
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.UsedCount, p => p.UsedCount - 1), ct);
            var items = await db.OrderItems.AsNoTracking().Where(i => i.OrderId == id)
                .OrderBy(i => i.ProductId).Select(i => new { i.ProductId, i.Quantity }).ToListAsync(ct);
            foreach (var item in items)
                await db.Products.Where(p => p.Id == item.ProductId)
                    .ExecuteUpdateAsync(s => s.SetProperty(p => p.Stock, p => p.Stock + item.Quantity), ct);
        }
        await tx.CommitAsync(ct);
    }

    private static NotFoundException NotFound() => new("Order not found.");
}
