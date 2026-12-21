using ShopLaptop.Core.Exceptions;

namespace ShopLaptop.Core.Common;

// Shared paging shape from docs/api/README.md.
public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);

public sealed record PageQuery(int Page = 1, int PageSize = 20)
{
    public const int MaxPageSize = 100;

    /// <exception cref="ValidationException">errors.page / errors.pageSize when out of range</exception>
    public void EnsureValid()
    {
        var errors = new Dictionary<string, string[]>();
        if (Page < 1) errors["page"] = ["page must be at least 1."];
        if (PageSize is < 1 or > MaxPageSize) errors["pageSize"] = [$"pageSize must be between 1 and {MaxPageSize}."];
        if (errors.Count > 0) throw new ValidationException(errors);
    }
}
