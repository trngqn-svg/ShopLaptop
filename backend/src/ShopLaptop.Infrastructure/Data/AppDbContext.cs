using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ShopLaptop.Core.Auth;
using ShopLaptop.Core.Catalog;
using ShopLaptop.Infrastructure.Identity;

namespace ShopLaptop.Infrastructure.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : IdentityDbContext<AppUser>(options)
{
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Brand> Brands => Set<Brand>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductImage> ProductImages => Set<ProductImage>();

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

        MapNamed<Brand>(builder);
        MapNamed<Category>(builder);

        builder.Entity<Product>(e =>
        {
            e.Property(p => p.Sku).HasMaxLength(50);
            e.Property(p => p.Name).HasMaxLength(200);
            e.Property(p => p.Slug).HasMaxLength(260);
            e.Property(p => p.Description).HasMaxLength(5000);
            e.Property(p => p.Price).HasPrecision(18, 2);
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
