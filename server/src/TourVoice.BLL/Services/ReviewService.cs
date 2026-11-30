using TourVoice.BLL.Dtos;
using TourVoice.BLL.Exceptions;
using TourVoice.DAL.Data;
using TourVoice.DAL.Entities;
using TourVoice.DAL.Repositories;

namespace TourVoice.BLL.Services;

public class ReviewService : IReviewService
{
    public const int MinRating = 1;
    public const int MaxRating = 5;
    public const int LatestLimit = 50;

    private readonly IReviewRepository _reviews;
    private readonly IPlaceRepository _places;
    private readonly TimeProvider _clock;

    public ReviewService(IReviewRepository reviews, IPlaceRepository places, TimeProvider clock)
    {
        _reviews = reviews;
        _places = places;
        _clock = clock;
    }

    public async Task<PlaceReviewsDto> GetForPlaceAsync(string slug, int? customerId)
    {
        var placeId = await _places.GetPublishedFoodIdBySlugAsync(slug) ?? throw new PlaceNotFoundException();

        var (count, average) = await _reviews.GetSummaryAsync(placeId);
        var items = await _reviews.GetLatestForPlaceAsync(placeId, LatestLimit);
        var mine = customerId is int uid ? await _reviews.GetAsync(uid, placeId) : null;

        return new PlaceReviewsDto(Math.Round(average, 1), count, items.Select(ToDto).ToList(),
            mine is null ? null : ToDto(mine));
    }

    public async Task<ReviewDto> SaveAsync(int userId, int placeId, SaveReviewRequest request)
    {
        if (request.Rating is < MinRating or > MaxRating)
            throw new ValidationException("invalid_rating", $"Số sao phải từ {MinRating} đến {MaxRating}.");
        var comment = string.IsNullOrWhiteSpace(request.Comment) ? null : request.Comment.Trim();
        if (comment?.Length > TourVoiceDbContext.ReviewCommentMaxLength)
            throw new ValidationException("comment_too_long",
                $"Bình luận tối đa {TourVoiceDbContext.ReviewCommentMaxLength} ký tự.");
        if (!await _places.IsPublishedFoodAsync(placeId)) throw new PlaceNotFoundException();

        var now = _clock.GetUtcNow().UtcDateTime;
        var review = await _reviews.GetAsync(userId, placeId);
        if (review is null)
        {
            await _reviews.AddAsync(new Review
            {
                UserId = userId, PlaceId = placeId, Rating = request.Rating, Comment = comment,
                CreatedAt = now, UpdatedAt = now,
            });
            // Doc lai de co User (ten hien thi).
            review = await _reviews.GetAsync(userId, placeId) ?? throw new PlaceNotFoundException();
        }
        else
        {
            review.Rating = request.Rating;
            review.Comment = comment;
            review.UpdatedAt = now;
            await _reviews.SaveChangesAsync();
        }

        return ToDto(review);
    }

    public async Task DeleteAsync(int userId, int placeId)
    {
        var review = await _reviews.GetAsync(userId, placeId);
        if (review is not null) await _reviews.RemoveAsync(review);
    }

    private static ReviewDto ToDto(Review r) => new(r.Id, r.User.FullName, r.Rating, r.Comment, r.UpdatedAt);
}
