using TourVoice.BLL.Dtos;

namespace TourVoice.BLL.Services;

public interface IReviewService
{
    /// <exception cref="Exceptions.NotFoundException">Khong phai mon da Published.</exception>
    Task<PlaceReviewsDto> GetForPlaceAsync(string slug, int? customerId);

    /// <summary>Tao moi hoac ghi de danh gia cua khach cho mon.</summary>
    /// <exception cref="Exceptions.ValidationException">Rating ngoai 1..5 hoac binh luan qua dai.</exception>
    /// <exception cref="Exceptions.NotFoundException">Khong phai mon da Published.</exception>
    Task<ReviewDto> SaveAsync(int userId, int placeId, SaveReviewRequest request);

    Task DeleteAsync(int userId, int placeId);
}
