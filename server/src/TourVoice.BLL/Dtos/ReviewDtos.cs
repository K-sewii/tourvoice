namespace TourVoice.BLL.Dtos;

public record ReviewDto(int Id, string AuthorName, int Rating, string? Comment, DateTime UpdatedAt);

/// <summary><see cref="Mine"/> chi co khi request kem JWT Customer va khach da danh gia mon nay.</summary>
public record PlaceReviewsDto(double Average, int Count, List<ReviewDto> Items, ReviewDto? Mine);

public record SaveReviewRequest(int Rating, string? Comment);
