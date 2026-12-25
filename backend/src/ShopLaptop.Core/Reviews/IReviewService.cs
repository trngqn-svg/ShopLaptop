using ShopLaptop.Core.Common;

namespace ShopLaptop.Core.Reviews;

// docs/api/reviews.md. `asAdmin` lets the caller see inactive products.
public interface IReviewService
{
    Task<ReviewListDto> ListAsync(int productId, ReviewQuery query, bool asAdmin, CancellationToken ct);
    Task<MyReviewDto> GetMineAsync(int productId, string userId, bool asAdmin, CancellationToken ct);
    Task<(ModeratedReviewDto Review, bool Created)> SaveMineAsync(int productId, string userId, bool asAdmin, SaveReviewRequest request, CancellationToken ct);
    Task DeleteMineAsync(int productId, string userId, bool asAdmin, CancellationToken ct);
    Task<ModeratedReviewDto> RequestRecheckAsync(int productId, string userId, bool asAdmin, CancellationToken ct);

    // Admin
    Task<PagedResult<ModeratedReviewDto>> ListAllAsync(AllReviewsQuery query, CancellationToken ct);
    Task<ModeratedReviewDto> SetVisibilityAsync(int id, string adminId, SetReviewVisibilityRequest request, CancellationToken ct);
    Task<PagedResult<ModerationEntryDto>> HistoryAsync(int id, PageQuery page, CancellationToken ct);
}
