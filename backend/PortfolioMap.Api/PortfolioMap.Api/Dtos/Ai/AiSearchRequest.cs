using System.ComponentModel.DataAnnotations;

namespace PortfolioMap.Api.Dtos.Ai;

public sealed class AiSearchRequest
{
    [Required(ErrorMessage = "Query là bắt buộc")]
    [StringLength(300, ErrorMessage = "Query không được vượt quá 300 ký tự")]
    public string Query { get; init; } = string.Empty;
}
