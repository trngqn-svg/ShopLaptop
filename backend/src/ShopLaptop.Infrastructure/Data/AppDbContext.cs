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
