using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using ShopLaptop.Core;
using ShopLaptop.Infrastructure.Identity;

namespace ShopLaptop.Infrastructure.Data;

public static class IdentitySeeder
{
    public static async Task SeedAsync(IServiceProvider services, string? adminEmail, string? adminPassword, CancellationToken ct = default)
    {
        using var scope = services.CreateScope();
        await SeedRolesAsync(scope.ServiceProvider, ct);
        await SeedAdminAsync(scope.ServiceProvider, adminEmail, adminPassword, ct);
    }

    public static async Task SeedRolesAsync(IServiceProvider services, CancellationToken ct = default)
    {
        var roles = services.GetRequiredService<RoleManager<IdentityRole>>();
        foreach (var role in Roles.All)
        {
            ct.ThrowIfCancellationRequested();
            if (!await roles.RoleExistsAsync(role))
                Check(await roles.CreateAsync(new IdentityRole(role)), $"create role {role}");
        }
    }

    // Creates the first admin from config, only when no admin exists. No endpoint can grant Admin.
    private static async Task SeedAdminAsync(IServiceProvider services, string? email, string? password, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password)) return;
        var users = services.GetRequiredService<UserManager<AppUser>>();
        if ((await users.GetUsersInRoleAsync(Roles.Admin)).Count > 0) return;
        ct.ThrowIfCancellationRequested();

        var admin = new AppUser { UserName = email, Email = email, EmailConfirmed = true, FullName = "Administrator", CreatedAt = DateTime.UtcNow };
        Check(await users.CreateAsync(admin, password), "create seed admin");
        Check(await users.AddToRoleAsync(admin, Roles.Admin), "add seed admin to Admin role");
    }

    private static void Check(IdentityResult result, string action)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException($"Seeding failed to {action}: {string.Join("; ", result.Errors.Select(e => e.Description))}");
    }
}
