using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;

namespace ShopLaptop.Core.Customers;

// Query rules from docs/api/customers.md.
public static class CustomerRules
{
    private const int MaxSearchLength = 100;
    private static readonly string[] Sorts = ["newest", "name_asc", "orders_desc", "spent_desc"];

    /// <exception cref="ValidationException">errors.page, pageSize, sort, q</exception>
    public static void EnsureValid(CustomerQuery q)
    {
        new PageQuery(q.Page, q.PageSize).EnsureValid();
        var errors = new Dictionary<string, string[]>();
        if (q.Sort is not null && !Sorts.Contains(q.Sort)) errors["sort"] = [$"sort must be one of: {string.Join(", ", Sorts)}."];
        if (q.Q?.Trim().Length > MaxSearchLength) errors["q"] = [$"q must be at most {MaxSearchLength} characters."];
        if (errors.Count > 0) throw new ValidationException(errors);
    }
}
