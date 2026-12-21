using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using ShopLaptop.Api;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Tests.Support;

// One API host + one test DB for the whole run. See docs/architecture.md#tests.
public sealed class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private string _connectionString = "";

    public string ConnectionString => _connectionString;

    public async Task InitializeAsync()
    {
        DotEnv.Load();
        _connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Test")
            ?? throw new InvalidOperationException("ConnectionStrings__Test is not set (backend/.env or environment).");
        EnsureTestDatabase(_connectionString);

        // Set before the host starts; DotEnv.Load never overrides an existing variable, so the app cannot reach the dev DB.
        Environment.SetEnvironmentVariable("ConnectionStrings__Default", _connectionString);

        var options = new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(_connectionString).Options;
        await using (var db = new AppDbContext(options))
        {
            await db.Database.EnsureDeletedAsync();
            await db.Database.MigrateAsync();
        }

        _ = Services; // starts the host, which seeds the roles
    }

    // Empties every table except the migrations history, then re-seeds the roles.
    public async Task ResetAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        EnsureTestDatabase(db.Database.GetConnectionString()!);

        var tables = await db.Database
            .SqlQueryRaw<string>("""SELECT tablename AS "Value" FROM pg_tables WHERE schemaname = 'public' AND tablename <> '__EFMigrationsHistory'""")
            .ToListAsync();
        if (tables.Count > 0)
        {
#pragma warning disable EF1002 // table names come from pg_tables, not user input
            await db.Database.ExecuteSqlRawAsync(
                $"TRUNCATE {string.Join(", ", tables.Select(t => $"\"{t}\""))} RESTART IDENTITY CASCADE");
#pragma warning restore EF1002
        }

        await IdentitySeeder.SeedRolesAsync(scope.ServiceProvider);
    }

    private static void EnsureTestDatabase(string connectionString)
    {
        var database = new NpgsqlConnectionStringBuilder(connectionString).Database;
        if (database is null || !database.EndsWith("_test", StringComparison.Ordinal))
            throw new InvalidOperationException($"Refusing to run tests against database '{database}': its name must end with _test.");
    }

    Task IAsyncLifetime.DisposeAsync() => base.DisposeAsync().AsTask();
}
