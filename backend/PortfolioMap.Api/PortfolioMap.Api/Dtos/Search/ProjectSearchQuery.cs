namespace PortfolioMap.Api.Dtos.Search;

using System.ComponentModel.DataAnnotations;

/// <summary>Tham số GET /api/projects. Tất cả đều tùy chọn.</summary>
public class ProjectSearchQuery
{
    [StringLength(300, ErrorMessage = "Từ khóa tối đa 300 ký tự")]
    public string? Keyword { get; set; }
    public int? Tag { get; set; }
    /// <summary>Web, Mobile, Game, AI, Other. Để kiểu string để trả đúng câu lỗi của hợp đồng.</summary>
    public string? Type { get; set; }
    public string[]? Types { get; set; }
    public int[]? TagIds { get; set; }
    public int? UniversityId { get; set; }
    public double? MinLat { get; set; }
    public double? MaxLat { get; set; }
    public double? MinLng { get; set; }
    public double? MaxLng { get; set; }
    /// <summary>"newest" (mặc định) hoặc "views".</summary>
    public string? Sort { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}