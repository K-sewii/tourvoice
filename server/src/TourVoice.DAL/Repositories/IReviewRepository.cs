using TourVoice.DAL.Entities;

namespace TourVoice.DAL.Repositories;

public interface IReviewRepository
{
    /// <summary>Danh gia moi nhat cua mon, kem User (de lay ten hien thi).</summary>
    Task<List<Review>> GetLatestForPlaceAsync(int placeId, int take);

    Task<(int Count, double Average)> GetSummaryAsync(int placeId);

    /// <summary>Kem User; entity duoc track de cap nhat/xoa.</summary>
    Task<Review?> GetAsync(int userId, int placeId);

    Task AddAsync(Review review);
    Task RemoveAsync(Review review);
    Task SaveChangesAsync();
}
