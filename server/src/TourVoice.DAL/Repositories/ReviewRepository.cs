using Microsoft.EntityFrameworkCore;
using TourVoice.DAL.Data;
using TourVoice.DAL.Entities;

namespace TourVoice.DAL.Repositories;

public class ReviewRepository : IReviewRepository
{
    private readonly TourVoiceDbContext _db;
    public ReviewRepository(TourVoiceDbContext db) => _db = db;

    public Task<List<Review>> GetLatestForPlaceAsync(int placeId, int take) =>
        _db.Reviews.AsNoTracking()
            .Include(r => r.User)
            .Where(r => r.PlaceId == placeId)
            .OrderByDescending(r => r.UpdatedAt)
            .Take(take)
            .ToListAsync();

    public async Task<(int Count, double Average)> GetSummaryAsync(int placeId)
    {
        var stats = await _db.Reviews.Where(r => r.PlaceId == placeId)
            .GroupBy(r => r.PlaceId)
            .Select(g => new { Count = g.Count(), Average = g.Average(r => (double)r.Rating) })
            .FirstOrDefaultAsync();
        return stats is null ? (0, 0) : (stats.Count, stats.Average);
    }

    public Task<Review?> GetAsync(int userId, int placeId) =>
        _db.Reviews.Include(r => r.User).FirstOrDefaultAsync(r => r.UserId == userId && r.PlaceId == placeId);

    public async Task AddAsync(Review review)
    {
        _db.Reviews.Add(review);
        await _db.SaveChangesAsync();
    }

    public async Task RemoveAsync(Review review)
    {
        _db.Reviews.Remove(review);
        await _db.SaveChangesAsync();
    }

    public Task SaveChangesAsync() => _db.SaveChangesAsync();
}
