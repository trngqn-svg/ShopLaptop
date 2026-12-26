namespace ShopLaptop.Core.Dashboard;

// docs/api/dashboard.md. Admin only; the controller checks the role.
public interface IDashboardService
{
    Task<DashboardDto> GetAsync(int days, CancellationToken ct);
}
