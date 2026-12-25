using ShopLaptop.Core.Catalog;

namespace ShopLaptop.Infrastructure.Catalog;

public sealed class PricedProduct
{
    public required Product Product { get; init; }
    public required bool OnSale { get; init; }
    public required decimal FinalPrice { get; init; }
}

public static class ProductPricing
{
    // Business rule 7, the only place that decides whether a sale is active. Runs in SQL, so results can be filtered and sorted by it.
    public static IQueryable<PricedProduct> WithFinalPrice(this IQueryable<Product> products, DateTime now)
        => products
            .Select(p => new
            {
                Product = p,
                OnSale = p.SaleEnabled && (p.SaleStartsAt == null || p.SaleStartsAt <= now) && (p.SaleEndsAt == null || p.SaleEndsAt > now),
            })
            .Select(x => new PricedProduct
            {
                Product = x.Product,
                OnSale = x.OnSale,
                FinalPrice = x.OnSale ? x.Product.SalePrice!.Value : x.Product.Price,
            });
}
