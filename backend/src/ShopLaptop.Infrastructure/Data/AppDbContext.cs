using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ShopLaptop.Core.Auth;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Core.Chat;
using ShopLaptop.Core.Favorites;
using ShopLaptop.Core.Orders;
using ShopLaptop.Core.Promotions;
using ShopLaptop.Core.Reviews;
using ShopLaptop.Infrastructure.Identity;

namespace ShopLaptop.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<AppUser>(options)
{
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<UserAvatar> UserAvatars => Set<UserAvatar>();
    public DbSet<Brand> Brands => Set<Brand>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductImage> ProductImages => Set<ProductImage>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<OrderStatusChange> OrderStatusChanges => Set<OrderStatusChange>();
    public DbSet<Promotion> Promotions => Set<Promotion>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<ReviewModeration> ReviewModerations => Set<ReviewModeration>();
    public DbSet<Favorite> Favorites => Set<Favorite>();
    public DbSet<ChatAnswer> ChatAnswers => Set<ChatAnswer>();
    public DbSet<ChatSearch> ChatSearches => Set<ChatSearch>();
    public DbSet<ChatSuggestion> ChatSuggestions => Set<ChatSuggestion>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<AppUser>().Property(u => u.FullName).HasMaxLength(200);

        builder.Entity<RefreshToken>(e =>
        {
            e.Property(t => t.TokenHash).HasMaxLength(64);
            e.HasIndex(t => t.TokenHash).IsUnique();
            e.HasOne<AppUser>().WithMany().HasForeignKey(t => t.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<UserAvatar>(e =>
        {
            e.HasKey(a => a.UserId);
            e.HasOne<AppUser>().WithOne().HasForeignKey<UserAvatar>(a => a.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        MapNamed<Brand>(builder);
        MapNamed<Category>(builder);

        builder.Entity<Product>(e =>
        {
            e.Property(p => p.Sku).HasMaxLength(50);
            e.Property(p => p.Name).HasMaxLength(200);
            e.Property(p => p.Slug).HasMaxLength(260);
            e.Property(p => p.Description).HasMaxLength(5000);
            e.Property(p => p.Price).HasPrecision(18, 2);
            e.Property(p => p.SalePrice).HasPrecision(18, 2);
            e.ToTable(t => t.HasCheckConstraint("CK_Products_SalePrice",
                "NOT \"SaleEnabled\" OR (\"SalePrice\" IS NOT NULL AND \"SalePrice\" < \"Price\")"));
            e.Property(p => p.Cpu).HasMaxLength(100);
            e.Property(p => p.Gpu).HasMaxLength(100);
            e.Property(p => p.ScreenInches).HasPrecision(3, 1);
            e.Property(p => p.Version).IsRowVersion(); // Npgsql maps a uint row version to xmin
            e.HasIndex(p => p.Slug).IsUnique();
            // Case-insensitive sku uniqueness is a unique index on lower("Sku"), created in the AddProducts migration.
            e.HasOne(p => p.Brand).WithMany().HasForeignKey(p => p.BrandId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(p => p.Category).WithMany().HasForeignKey(p => p.CategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(p => p.Images).WithOne().HasForeignKey(i => i.ProductId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<ProductImage>().Property(i => i.Url).HasMaxLength(500);

        builder.Entity<Order>(e =>
        {
            e.Property(o => o.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(o => o.ShippingName).HasMaxLength(200);
            e.Property(o => o.ShippingPhone).HasMaxLength(16);
            e.Property(o => o.ShippingAddress).HasMaxLength(500);
            e.Property(o => o.Total).HasPrecision(18, 2);
            e.Property(o => o.Discount).HasPrecision(18, 2).HasDefaultValue(0m);
            e.Property(o => o.PromotionCode).HasMaxLength(PromotionRules.MaxCodeLength);
            e.HasOne<Promotion>().WithMany().HasForeignKey(o => o.PromotionId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(o => new { o.UserId, o.CreatedAt });
            // Orders are history: deleting a user or product with orders is refused.
            e.HasOne<AppUser>().WithMany().HasForeignKey(o => o.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(o => o.Items).WithOne().HasForeignKey(i => i.OrderId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(o => o.StatusHistory).WithOne().HasForeignKey(h => h.OrderId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<OrderItem>(e =>
        {
            e.Property(i => i.ProductName).HasMaxLength(200);
            e.Property(i => i.UnitPrice).HasPrecision(18, 2);
            e.HasOne<Product>().WithMany().HasForeignKey(i => i.ProductId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Promotion>(e =>
        {
            e.Property(p => p.Code).HasMaxLength(PromotionRules.MaxCodeLength);
            e.HasIndex(p => p.Code).IsUnique(); // always stored in upper case
            e.Property(p => p.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(p => p.Value).HasPrecision(18, 2);
            e.Property(p => p.MaxDiscount).HasPrecision(18, 2);
            e.Property(p => p.MinSubtotal).HasPrecision(18, 2);
        });

        builder.Entity<OrderStatusChange>(e =>
        {
            e.Property(h => h.Status).HasConversion<string>().HasMaxLength(20);
            e.HasOne<AppUser>().WithMany().HasForeignKey(h => h.ActorId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Review>(e =>
        {
            e.Property(r => r.Comment).HasMaxLength(ReviewRules.MaxCommentLength);
            e.Property(r => r.HiddenReason).HasMaxLength(ReviewRules.MaxReasonLength);
            e.Property(r => r.Version).IsRowVersion(); // xmin, as on Product
            // Covers deleted rows too, so writing again must reuse the old row and its moderation state.
            e.HasIndex(r => new { r.ProductId, r.UserId }).IsUnique();
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Reviews_Rating", "\"Rating\" BETWEEN 1 AND 5");
                t.HasCheckConstraint("CK_Reviews_HiddenReason", "\"IsHidden\" = (\"HiddenReason\" IS NOT NULL)");
            });
            e.HasOne(r => r.Product).WithMany(p => p.Reviews).HasForeignKey(r => r.ProductId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<AppUser>().WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Restrict);
        });
        builder.Entity<ReviewModeration>(e =>
        {
            e.Property(m => m.Action).HasConversion<string>().HasMaxLength(20);
            e.Property(m => m.Reason).HasMaxLength(ReviewRules.MaxReasonLength);
            e.HasOne<Review>().WithMany().HasForeignKey(m => m.ReviewId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<AppUser>().WithMany().HasForeignKey(m => m.ActorId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Favorite>(e =>
        {
            e.HasKey(f => new { f.UserId, f.ProductId });
            e.HasOne(f => f.Product).WithMany().HasForeignKey(f => f.ProductId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<AppUser>().WithMany().HasForeignKey(f => f.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<ChatAnswer>(e =>
        {
            e.Property(a => a.Id).ValueGeneratedNever(); // a random v4 set by the service: it works like a password for clicks
            e.HasMany(a => a.Searches).WithOne().HasForeignKey(s => s.AnswerId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(a => a.Suggestions).WithOne().HasForeignKey(s => s.AnswerId).OnDelete(DeleteBehavior.Cascade);
        });
        builder.Entity<ChatSearch>(e =>
        {
            e.Property(s => s.Cpu).HasMaxLength(ChatRules.MaxRecordedLength);
            e.Property(s => s.MinPrice).HasPrecision(18, 2);
            e.Property(s => s.MaxPrice).HasPrecision(18, 2);
        });
        builder.Entity<ChatSuggestion>(e =>
        {
            e.HasKey(s => new { s.AnswerId, s.ProductId });
            e.HasOne<Product>().WithMany().HasForeignKey(s => s.ProductId).OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void MapNamed<T>(ModelBuilder builder) where T : class, INamedEntity
    {
        builder.Entity<T>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(NamedEntityRules.MaxNameLength);
            e.Property(x => x.Slug).HasMaxLength(NamedEntityRules.MaxNameLength);
            e.HasIndex(x => x.Slug).IsUnique();
        });
    }
}
