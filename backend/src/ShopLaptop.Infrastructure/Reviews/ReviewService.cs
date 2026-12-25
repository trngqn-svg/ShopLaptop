using Microsoft.EntityFrameworkCore;
using Npgsql;
using ShopLaptop.Core.Common;
using ShopLaptop.Core.Exceptions;
using ShopLaptop.Core.Reviews;
using ShopLaptop.Infrastructure.Data;

namespace ShopLaptop.Infrastructure.Reviews;

// docs/api/reviews.md. Every query says `DeletedAt == null` unless it must see deleted rows.
public sealed class ReviewService(AppDbContext db) : IReviewService
{
    public async Task<ReviewListDto> ListAsync(int productId, ReviewQuery q, bool asAdmin, CancellationToken ct)
    {
        ReviewRules.EnsureValid(q);
        await EnsureProductAsync(productId, asAdmin, ct);

        var reviews = db.Reviews.AsNoTracking().Where(r => r.ProductId == productId && !r.IsHidden && r.DeletedAt == null);
        var counts = await reviews.GroupBy(r => r.Rating).ToDictionaryAsync(g => g.Key, g => g.Count(), ct);
        var distribution = Enumerable.Range(ReviewRules.MinRating, ReviewRules.MaxRating)
            .ToDictionary(stars => stars, stars => counts.GetValueOrDefault(stars));
        var reviewCount = distribution.Values.Sum();
        decimal? average = reviewCount == 0 ? null : (decimal)distribution.Sum(d => d.Key * d.Value) / reviewCount;

        if (q.Rating.Length > 0) reviews = reviews.Where(r => q.Rating.Contains(r.Rating));
        var sorted = q.Sort switch
        {
            "oldest" => reviews.OrderBy(r => r.CreatedAt).ThenBy(r => r.Id),
            "rating_desc" => reviews.OrderByDescending(r => r.Rating).ThenByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id),
            "rating_asc" => reviews.OrderBy(r => r.Rating).ThenByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id),
            _ => reviews.OrderByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id),
        };
        var items = await sorted
            .Skip((q.Page - 1) * q.PageSize).Take(q.PageSize)
            .Join(db.Users, r => r.UserId, u => u.Id, (r, u) => new ReviewDto(
                r.Id, r.ProductId, u.FullName, r.Rating, r.Comment, true, r.UpdatedAt != r.CreatedAt, r.CreatedAt, r.UpdatedAt))
            .ToListAsync(ct);
        var total = q.Rating.Length > 0 ? q.Rating.Distinct().Sum(stars => distribution[stars]) : reviewCount;
        return new ReviewListDto(items, q.Page, q.PageSize, total, ReviewRules.RoundAverage(average), reviewCount, distribution);
    }

    public async Task<MyReviewDto> GetMineAsync(int productId, string userId, bool asAdmin, CancellationToken ct)
    {
        await EnsureProductAsync(productId, asAdmin, ct);
        var review = await ToModerated(Mine(productId, userId).Where(r => r.DeletedAt == null)).SingleOrDefaultAsync(ct);
        if (review is not null) return new MyReviewDto(MyReviewStatus.Reviewed, null, review);
        var block = await BlockAsync(productId, userId, ct);
        return new MyReviewDto(block is null ? MyReviewStatus.CanReview : MyReviewStatus.NotEligible, block, null);
    }

    public async Task<(ModeratedReviewDto Review, bool Created)> SaveMineAsync(
        int productId, string userId, bool asAdmin, SaveReviewRequest request, CancellationToken ct)
    {
        var (rating, comment) = ReviewRules.Valid(request);
        await EnsureProductAsync(productId, asAdmin, ct);
        if (await BlockAsync(productId, userId, ct) is { } block) throw new ReviewNotAllowedException(block);

        var now = DateTime.UtcNow;
        var review = await Mine(productId, userId).SingleOrDefaultAsync(ct); // deleted rows included
        var created = review is null || review.DeletedAt is not null;
        if (review is null)
        {
            review = new Review { ProductId = productId, UserId = userId };
            db.Reviews.Add(review);
        }
        if (created)
        {
            // A deleted review starts over, except for its moderation state (business rule 8).
            review.DeletedAt = null;
            review.CreatedAt = review.UpdatedAt = now;
        }
        else if (review.Rating != rating || review.Comment != comment)
        {
            review.UpdatedAt = now;
        }
        review.Rating = rating;
        review.Comment = comment;
        await SaveAsync(ct);
        return (await GetAsync(review.Id, ct), created);
    }

    public async Task DeleteMineAsync(int productId, string userId, bool asAdmin, CancellationToken ct)
    {
        var review = await FindMineAsync(productId, userId, asAdmin, ct);
        review.DeletedAt = DateTime.UtcNow;
        review.RecheckRequestedAt = null;
        await SaveAsync(ct);
    }

    public async Task<ModeratedReviewDto> RequestRecheckAsync(int productId, string userId, bool asAdmin, CancellationToken ct)
    {
        var review = await FindMineAsync(productId, userId, asAdmin, ct);
        if (!review.IsHidden) throw new ConflictException("Only a hidden review can be checked again.");
        if (review.RecheckRequestedAt is not null) throw new ConflictException("This review is already waiting to be checked.");
        review.RecheckRequestedAt = DateTime.UtcNow;
        Record(review.Id, ModerationAction.RecheckRequested, null, userId);
        await SaveAsync(ct);
        return await GetAsync(review.Id, ct);
    }

    public async Task<PagedResult<ModeratedReviewDto>> ListAllAsync(AllReviewsQuery q, CancellationToken ct)
    {
        new PageQuery(q.Page, q.PageSize).EnsureValid();
        var reviews = db.Reviews.AsNoTracking().Where(r => r.DeletedAt == null);
        if (q.ProductId is { } productId) reviews = reviews.Where(r => r.ProductId == productId);
        if (q.IsHidden is { } isHidden) reviews = reviews.Where(r => r.IsHidden == isHidden);
        if (q.RecheckRequested) reviews = reviews.Where(r => r.RecheckRequestedAt != null);

        var total = await reviews.CountAsync(ct);
        var items = await ToModerated(reviews
                .OrderByDescending(r => r.CreatedAt).ThenByDescending(r => r.Id)
                .Skip((q.Page - 1) * q.PageSize).Take(q.PageSize))
            .ToListAsync(ct);
        return new PagedResult<ModeratedReviewDto>(items, q.Page, q.PageSize, total);
    }

    public async Task<ModeratedReviewDto> SetVisibilityAsync(int id, string adminId, SetReviewVisibilityRequest request, CancellationToken ct)
    {
        var (isHidden, reason) = ReviewRules.Valid(request);
        var review = await db.Reviews.SingleOrDefaultAsync(r => r.Id == id && r.DeletedAt == null, ct) ?? throw NotFound();
        // Hiding again is a new decision with a new reason; restoring a public review is nothing to record.
        if (isHidden || review.IsHidden)
        {
            review.IsHidden = isHidden;
            review.HiddenReason = isHidden ? reason : null;
            review.RecheckRequestedAt = null;
            Record(id, isHidden ? ModerationAction.Hidden : ModerationAction.Restored, reason, adminId);
            await SaveAsync(ct);
        }
        return await GetAsync(id, ct);
    }

    public async Task<PagedResult<ModerationEntryDto>> HistoryAsync(int id, PageQuery page, CancellationToken ct)
    {
        page.EnsureValid();
        if (!await db.Reviews.AnyAsync(r => r.Id == id, ct)) throw NotFound(); // deleted ones keep their history
        var entries = db.ReviewModerations.AsNoTracking().Where(m => m.ReviewId == id);
        var total = await entries.CountAsync(ct);
        var items = await entries.OrderByDescending(m => m.Id)
            .Skip((page.Page - 1) * page.PageSize).Take(page.PageSize)
            .Join(db.Users, m => m.ActorId, u => u.Id, (m, u) => new ModerationEntryDto(m.Id, m.Action, m.Reason, u.FullName, m.CreatedAt))
            .ToListAsync(ct);
        return new PagedResult<ModerationEntryDto>(items, page.Page, page.PageSize, total);
    }

    private IQueryable<Review> Mine(int productId, string userId)
        => db.Reviews.Where(r => r.ProductId == productId && r.UserId == userId);

    private async Task<Review> FindMineAsync(int productId, string userId, bool asAdmin, CancellationToken ct)
    {
        await EnsureProductAsync(productId, asAdmin, ct);
        return await Mine(productId, userId).SingleOrDefaultAsync(r => r.DeletedAt == null, ct) ?? throw NotFound();
    }

    private IQueryable<ModeratedReviewDto> ToModerated(IQueryable<Review> reviews)
        => reviews.AsNoTracking().Join(db.Users, r => r.UserId, u => u.Id, (r, u) => new ModeratedReviewDto(
            r.Id, r.ProductId, u.FullName, r.Rating, r.Comment, true, r.UpdatedAt != r.CreatedAt, r.CreatedAt, r.UpdatedAt,
            r.IsHidden, r.HiddenReason, r.RecheckRequestedAt, r.Product.Name, r.Product.Slug));

    private Task<ModeratedReviewDto> GetAsync(int id, CancellationToken ct)
        => ToModerated(db.Reviews.Where(r => r.Id == id)).SingleAsync(ct);

    private async Task<ReviewBlock?> BlockAsync(int productId, string userId, CancellationToken ct)
        => ReviewRules.BlockFor(await db.Orders
            .Where(o => o.UserId == userId && o.Items.Any(i => i.ProductId == productId))
            .Select(o => o.Status).Distinct().ToListAsync(ct));

    private async Task EnsureProductAsync(int productId, bool asAdmin, CancellationToken ct)
    {
        if (!await db.Products.AnyAsync(p => p.Id == productId && (asAdmin || p.IsActive), ct))
            throw new NotFoundException("Product not found.");
    }

    private void Record(int reviewId, ModerationAction action, string? reason, string actorId)
        => db.ReviewModerations.Add(new ReviewModeration
        {
            ReviewId = reviewId, Action = action, Reason = reason, ActorId = actorId, CreatedAt = DateTime.UtcNow,
        });

    // xmin catches two writes to one review; the unique index catches two first saves.
    private async Task SaveAsync(CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex is DbUpdateConcurrencyException
            || ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            throw new ConflictException("Review was changed. Try again.");
        }
    }

    private static NotFoundException NotFound() => new("Review not found.");
}
