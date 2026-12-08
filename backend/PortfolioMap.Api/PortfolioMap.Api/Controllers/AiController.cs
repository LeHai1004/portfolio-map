using Microsoft.AspNetCore.Mvc;
using PortfolioMap.Api.Dtos.Ai;
using PortfolioMap.Api.Dtos.Common;
using PortfolioMap.Api.Services;
using System.Security.Claims;

namespace PortfolioMap.Api.Controllers;

[ApiController]
[Route("api/ai")]
public sealed class AiController : ControllerBase
{
    private const int MaxHistoryItems = 6;
    private const int MaxHistoryContentLength = 2000;
    private readonly IAiChatService _aiChatService;

    public AiController(IAiChatService aiChatService)
    {
        _aiChatService = aiChatService;
    }

    [HttpPost("chat")]
    [ProducesResponseType(typeof(AiChatResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiErrorResponse), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AiChatResponse>> Chat(
        [FromBody] AiChatRequest request,
        CancellationToken cancellationToken)
    {
        request.UserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        request.UserRole = User.FindFirstValue(ClaimTypes.Role);

        var errors = new Dictionary<string, string[]>();
        if (request.History is { Count: > MaxHistoryItems })
        {
            errors["history"] = new[]
            {
                $"Lịch sử hội thoại không được vượt quá {MaxHistoryItems} mục"
            };
        }
        else if (request.History is not null)
        {
            for (var index = 0; index < request.History.Count; index++)
            {
                var item = request.History[index];
                if (item is null)
                {
                    errors[$"history[{index}]"] = new[] { "Mục lịch sử không hợp lệ" };
                    continue;
                }

                if (!string.Equals(item.Role, "user", StringComparison.OrdinalIgnoreCase) &&
                    !string.Equals(item.Role, "assistant", StringComparison.OrdinalIgnoreCase))
                {
                    errors[$"history[{index}].role"] = new[]
                    {
                        "Vai trò chỉ được là user hoặc assistant"
                    };
                }

                if (string.IsNullOrWhiteSpace(item.Content))
                {
                    errors[$"history[{index}].content"] = new[]
                    {
                        "Nội dung lịch sử không được để trống"
                    };
                }
                else if (item.Content.Length > MaxHistoryContentLength)
                {
                    errors[$"history[{index}].content"] = new[]
                    {
                        $"Nội dung lịch sử không được vượt quá {MaxHistoryContentLength} ký tự"
                    };
                }
            }
        }

        if (errors.Count > 0)
        {
            return BadRequest(new ApiErrorResponse(
                "Lịch sử hội thoại không hợp lệ",
                errors));
        }

        var response = await _aiChatService.ChatAsync(request, cancellationToken);
        return Ok(response);
    }
}
