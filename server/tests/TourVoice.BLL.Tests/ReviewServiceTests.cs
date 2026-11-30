using Moq;
using TourVoice.BLL.Dtos;
using TourVoice.BLL.Exceptions;
using TourVoice.BLL.Services;
using TourVoice.DAL.Entities;
using TourVoice.DAL.Repositories;
using Xunit;

namespace TourVoice.BLL.Tests;

public class ReviewServiceTests
{
    private static readonly DateTime Now = new(2026, 11, 30, 8, 0, 0, DateTimeKind.Utc);

    private readonly Mock<IReviewRepository> _reviews = new();
    private readonly Mock<IPlaceRepository> _places = new();
    private ReviewService Service => new(_reviews.Object, _places.Object, new FixedClock(Now));

    private static Review Rev(int userId, int rating, string name = "An", string? comment = null) =>
        new() { Id = userId, UserId = userId, PlaceId = 10, Rating = rating, Comment = comment,
            User = new User { Id = userId, FullName = name }, UpdatedAt = Now };

    [Fact]
    public async Task GetForPlaceAsync_KhongPhaiMon_Nem404()
    {
        await Assert.ThrowsAsync<PlaceNotFoundException>(() => Service.GetForPlaceAsync("cho-binh-tay", null));
    }

    [Fact]
    public async Task GetForPlaceAsync_TraTrungBinh_DanhSach_VaDanhGiaCuaToi()
    {
        _places.Setup(r => r.GetPublishedFoodIdBySlugAsync("pho-bo")).ReturnsAsync(10);
        _reviews.Setup(r => r.GetSummaryAsync(10)).ReturnsAsync((3, 4.333333));
        _reviews.Setup(r => r.GetLatestForPlaceAsync(10, ReviewService.LatestLimit))
            .ReturnsAsync([Rev(1, 5), Rev(2, 4, "Bình"), Rev(3, 4, "Chi")]);
        _reviews.Setup(r => r.GetAsync(2, 10)).ReturnsAsync(Rev(2, 4, "Bình"));

        var result = await Service.GetForPlaceAsync("pho-bo", 2);

        Assert.Equal(4.3, result.Average);
        Assert.Equal(3, result.Count);
        Assert.Equal(3, result.Items.Count);
        Assert.Equal("Bình", result.Mine?.AuthorName);
    }

    [Fact]
    public async Task GetForPlaceAsync_KhachVangLai_KhongCoMine()
    {
        _places.Setup(r => r.GetPublishedFoodIdBySlugAsync("pho-bo")).ReturnsAsync(10);
        _reviews.Setup(r => r.GetLatestForPlaceAsync(10, It.IsAny<int>())).ReturnsAsync([]);

        var result = await Service.GetForPlaceAsync("pho-bo", null);

        Assert.Null(result.Mine);
        _reviews.Verify(r => r.GetAsync(It.IsAny<int>(), It.IsAny<int>()), Times.Never);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(6)]
    public async Task SaveAsync_SoSaoNgoaiKhoang_Nem400(int rating)
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            Service.SaveAsync(1, 10, new SaveReviewRequest(rating, null)));
        Assert.Equal("invalid_rating", ex.Code);
    }

    [Fact]
    public async Task SaveAsync_BinhLuanQuaDai_Nem400()
    {
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            Service.SaveAsync(1, 10, new SaveReviewRequest(5, new string('a', 501))));
        Assert.Equal("comment_too_long", ex.Code);
    }

    [Fact]
    public async Task SaveAsync_KhongPhaiMonDaPublish_Nem404()
    {
        await Assert.ThrowsAsync<PlaceNotFoundException>(() => Service.SaveAsync(1, 10, new SaveReviewRequest(5, null)));
        _reviews.Verify(r => r.AddAsync(It.IsAny<Review>()), Times.Never);
    }

    [Fact]
    public async Task SaveAsync_ChuaDanhGia_TaoMoi_VaCatKhoangTrang()
    {
        _places.Setup(r => r.IsPublishedFoodAsync(10)).ReturnsAsync(true);
        Review? added = null;
        _reviews.Setup(r => r.AddAsync(It.IsAny<Review>())).Callback<Review>(r => added = r);
        _reviews.SetupSequence(r => r.GetAsync(1, 10))
            .ReturnsAsync((Review?)null)
            .ReturnsAsync(() => { added!.User = new User { FullName = "An" }; return added; });

        var result = await Service.SaveAsync(1, 10, new SaveReviewRequest(4, "  Ngon  "));

        Assert.NotNull(added);
        Assert.Equal(4, added.Rating);
        Assert.Equal("Ngon", added.Comment);
        Assert.Equal(Now, added.CreatedAt);
        Assert.Equal("An", result.AuthorName);
    }

    [Fact]
    public async Task SaveAsync_DaDanhGia_GhiDe()
    {
        _places.Setup(r => r.IsPublishedFoodAsync(10)).ReturnsAsync(true);
        var existing = Rev(1, 2, comment: "Cũ");
        existing.UpdatedAt = Now.AddDays(-3);
        _reviews.Setup(r => r.GetAsync(1, 10)).ReturnsAsync(existing);

        var result = await Service.SaveAsync(1, 10, new SaveReviewRequest(5, "   "));

        Assert.Equal(5, existing.Rating);
        Assert.Null(existing.Comment);
        Assert.Equal(Now, existing.UpdatedAt);
        Assert.Equal(5, result.Rating);
        _reviews.Verify(r => r.SaveChangesAsync(), Times.Once);
        _reviews.Verify(r => r.AddAsync(It.IsAny<Review>()), Times.Never);
    }

    [Fact]
    public async Task DeleteAsync_ChuaDanhGia_KhongLamGi()
    {
        await Service.DeleteAsync(1, 10);
        _reviews.Verify(r => r.RemoveAsync(It.IsAny<Review>()), Times.Never);
    }

    private sealed class FixedClock(DateTime utc) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => new(utc);
    }
}
