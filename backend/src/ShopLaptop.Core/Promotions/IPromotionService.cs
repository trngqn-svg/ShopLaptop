using ShopLaptop.Core.Common;

namespace ShopLaptop.Core.Promotions;

// docs/api/promotions.md.
public interface IPromotionService
{
    Task<PagedResult<PromotionDto>> ListAsync(PromotionQuery query, CancellationToken ct);
    Task<PromotionDto> GetAsync(int id, CancellationToken ct);
    Task<PromotionDto> CreateAsync(CreatePromotionRequest request, CancellationToken ct);
    Task<PromotionDto> UpdateAsync(int id, UpdatePromotionRequest request, CancellationToken ct);
    Task DeleteAsync(int id, CancellationToken ct);
    Task<PromotionPreviewDto> PreviewAsync(string userId, PreviewPromotionRequest request, CancellationToken ct);
}
