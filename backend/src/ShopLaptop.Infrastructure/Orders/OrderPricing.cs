using Microsoft.EntityFrameworkCore;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Core.Orders;
using ShopLaptop.Core.Promotions;
using ShopLaptop.Infrastructure.Catalog;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Infrastructure.Orders;

// What an order costs. Shared by placing an order and previewing a promotion code, so both always agree.
internal static class OrderPricing
{
    // Prices and names come from the DB, never from the client (business rule 1).
    /// <exception cref="ValidationException">errors["items[i].productId"] for unknown or hidden products</exception>
    public static async Task<List<OrderItem>> PriceItemsAsync(
        this AppDbContext db, IReadOnlyList<OrderRules.Line> lines, DateTime now, CancellationToken ct)
    {
        var ids = lines.Select(l => l.ProductId).ToList();
        var products = await db.Products.AsNoTracking()
            .Where(p => ids.Contains(p.Id) && p.IsActive)
            .WithFinalPrice(now)
            .Select(x => new { x.Product.Id, x.Product.Name, x.FinalPrice })
            .ToDictionaryAsync(p => p.Id, ct);
        var errors = lines.Where(l => !products.ContainsKey(l.ProductId))
            .ToDictionary(l => $"items[{l.Index}].productId", _ => new[] { "Product does not exist." });
        if (errors.Count > 0) throw new ValidationException(errors);

        return lines.Select(l => new OrderItem
        {
            ProductId = l.ProductId,
            ProductName = products[l.ProductId].Name,
            UnitPrice = products[l.ProductId].FinalPrice,
            Quantity = l.Quantity,
        }).ToList();
    }

    public static decimal Subtotal(this List<OrderItem> items) => items.Sum(i => i.UnitPrice * i.Quantity);

    /// <exception cref="PromotionNotUsableException">this user cannot use the code for this subtotal now</exception>
    public static async Task EnsureUsableAsync(
        this AppDbContext db, Promotion? promotion, string userId, decimal subtotal, DateTime now, CancellationToken ct)
    {
        var alreadyUsed = promotion is not null && await db.Orders.AnyAsync(
            o => o.PromotionId == promotion.Id && o.UserId == userId && o.Status != OrderStatus.Cancelled, ct);
        PromotionRules.EnsureUsable(promotion, alreadyUsed, subtotal, now);
    }
}
