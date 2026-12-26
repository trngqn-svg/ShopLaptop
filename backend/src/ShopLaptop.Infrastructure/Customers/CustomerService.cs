using Microsoft.EntityFrameworkCore;
using ShopLaptop.Core;
using ShopLaptop.Core.Auth;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Customers;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Core.Orders;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Infrastructure.Customers;

// docs/api/customers.md.
public sealed class CustomerService(AppDbContext db) : ICustomerService
{
    // A class with setters, not the DTO: EF can only filter and sort on properties it saw being set.
    private sealed class Row
    {
        public required string Id { get; init; }
        public required string FullName { get; init; }
        public required string Email { get; init; }
        public string? PhoneNumber { get; init; }
        public DateTime? CreatedAt { get; init; }
        public int OrderCount { get; init; }
        public decimal TotalSpent { get; init; }
        public DateTime? LastOrderAt { get; init; }
    }

    public async Task<PagedResult<CustomerSummaryDto>> ListAsync(CustomerQuery q, CancellationToken ct)
    {
        CustomerRules.EnsureValid(q);
        var rows = Rows();

        var text = q.Q?.Trim().ToLower();
        if (!string.IsNullOrEmpty(text))
        {
            var phone = PhoneNumber.Compact(text);
            rows = rows.Where(c => c.FullName.ToLower().Contains(text) || c.Email.ToLower().Contains(text)
                || (phone != "" && c.PhoneNumber != null && c.PhoneNumber.Contains(phone)));
        }
        if (q.HasOrders is { } hasOrders) rows = rows.Where(c => c.OrderCount > 0 == hasOrders);

        var total = await rows.CountAsync(ct);
        IOrderedQueryable<Row> sorted = q.Sort switch
        {
            "name_asc" => rows.OrderBy(c => c.FullName.ToLower()),
            "orders_desc" => rows.OrderByDescending(c => c.OrderCount),
            "spent_desc" => rows.OrderByDescending(c => c.TotalSpent),
            _ => rows.OrderByDescending(c => c.CreatedAt != null).ThenByDescending(c => c.CreatedAt), // Postgres puts null first
        };
        var items = await sorted.ThenBy(c => c.Id)
            .Skip((q.Page - 1) * q.PageSize).Take(q.PageSize)
            .Select(c => new CustomerSummaryDto(
                c.Id, c.FullName, c.Email, c.PhoneNumber, c.CreatedAt, c.OrderCount, c.TotalSpent, c.LastOrderAt))
            .ToListAsync(ct);
        return new PagedResult<CustomerSummaryDto>(items, q.Page, q.PageSize, total);
    }

    public async Task<CustomerDto> GetAsync(string id, CancellationToken ct)
    {
        var c = await Rows().SingleOrDefaultAsync(r => r.Id == id, ct) ?? throw new NotFoundException("Customer not found.");
        var image = await db.UserAvatars.AsNoTracking().Where(a => a.UserId == id).Select(a => a.Image).SingleOrDefaultAsync(ct);
        var counts = await db.Orders.Where(o => o.UserId == id)
            .GroupBy(o => o.Status).Select(g => new { g.Key, Count = g.Count() })
            .ToDictionaryAsync(g => g.Key, g => g.Count, ct);
        return new CustomerDto(
            c.Id, c.FullName, c.Email, c.PhoneNumber, c.CreatedAt, c.OrderCount, c.TotalSpent, c.LastOrderAt,
            image is null ? null : UserAvatar.ToDataUrl(image),
            Enum.GetValues<OrderStatus>().ToDictionary(s => s, s => counts.GetValueOrDefault(s)));
    }

    // Every account without the Admin role.
    // shortcut: sorting by orders or money sums every customer's orders; store the totals when there are tens of thousands of customers.
    private IQueryable<Row> Rows()
    {
        var admins = db.UserRoles.Join(db.Roles.Where(r => r.Name == Roles.Admin), ur => ur.RoleId, r => r.Id, (ur, _) => ur.UserId);
        return db.Users.AsNoTracking().Where(u => !admins.Contains(u.Id)).Select(u => new Row
        {
            Id = u.Id,
            FullName = u.FullName,
            Email = u.Email!,
            PhoneNumber = u.PhoneNumber,
            CreatedAt = u.CreatedAt,
            OrderCount = db.Orders.Count(o => o.UserId == u.Id && o.Status != OrderStatus.Cancelled),
            TotalSpent = db.Orders.Where(o => o.UserId == u.Id && o.Status == OrderStatus.Delivered).Sum(o => o.Total),
            LastOrderAt = db.Orders.Where(o => o.UserId == u.Id && o.Status != OrderStatus.Cancelled).Max(o => (DateTime?)o.CreatedAt),
        });
    }
}
