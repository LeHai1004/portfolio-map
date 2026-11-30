using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PortfolioMap.Api.Dtos.Ai;
using PortfolioMap.Api.Dtos.Common;
using PortfolioMap.Api.Services;

namespace PortfolioMap.Api.Controllers;

[ApiController]
[Route("api/ai")]
[Authorize]
public sealed class AiSearchController : ControllerBase
{
    private readonly IAiSearchService _aiSearchService;

    public AiSearchController(IAiSearchService aiSearchService)
    {
        _aiSearchService = aiSearchService;
    }

    [HttpPost("search")]
    [ProducesResponseType(typeof(AiSearchResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AiSearchResponse>> Search(
        [FromBody] AiSearchRequest request,
        CancellationToken cancellationToken)
    {
        var query = request.Query?.Trim() ?? string.Empty;
        if (string.IsNullOrEmpty(query))
        {
            return BadRequest(new ApiErrorResponse(
                "Query không được để trống",
                new Dictionary<string, string[]>
                {
                    ["query"] = new[] { "Query không được để trống" }
                }));
        }

        if (query.Length > 300)
        {
            return BadRequest(new ApiErrorResponse(
                "Query không được vượt quá 300 ký tự",
                new Dictionary<string, string[]>
                {
                    ["query"] = new[] { "Query không được vượt quá 300 ký tự" }
                }));
        }

        var response = await _aiSearchService.SearchAsync(query, cancellationToken);
        return Ok(response);
    }
}
