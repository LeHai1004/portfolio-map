using Microsoft.AspNetCore.Mvc;
using PortfolioMap.Api.Controllers;
using PortfolioMap.Api.Dtos.Ai;
using PortfolioMap.Api.Dtos.Common;
using PortfolioMap.Api.Services;

namespace PortfolioMap.Api.Tests;

public sealed class AiControllerTests
{
    [Fact]
    public async Task Chat_rejectsHistoryWithMoreThanSixItems()
    {
        var service = new StubAiChatService();
        var controller = new AiController(service);
        var request = new AiChatRequest
        {
            Message = "Tìm dự án",
            History = Enumerable.Range(0, 7)
                .Select(_ => new AiHistoryItem("user", "Xin chào"))
                .ToArray()
        };

        var result = await controller.Chat(request, CancellationToken.None);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result.Result);
        var error = Assert.IsType<ApiErrorResponse>(badRequest.Value);
        Assert.Contains("history", error.Errors.Keys);
        Assert.False(service.Called);
    }

    [Theory]
    [InlineData("system", "Xin chào", "role")]
    [InlineData("user", "", "content")]
    public async Task Chat_rejectsInvalidHistoryFields(
        string role,
        string content,
        string expectedField)
    {
        var service = new StubAiChatService();
        var controller = new AiController(service);
        var request = new AiChatRequest
        {
            Message = "Tìm dự án",
            History = new[] { new AiHistoryItem(role, content) }
        };

        var result = await controller.Chat(request, CancellationToken.None);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result.Result);
        var error = Assert.IsType<ApiErrorResponse>(badRequest.Value);
        Assert.Contains(
            error.Errors.Keys,
            key => key.StartsWith($"history[0].{expectedField}", StringComparison.Ordinal));
        Assert.False(service.Called);
    }

    [Fact]
    public async Task Chat_acceptsBoundedHistoryAndCallsService()
    {
        var service = new StubAiChatService();
        var controller = new AiController(service);
        var request = new AiChatRequest
        {
            Message = "Tìm dự án",
            History = new[] { new AiHistoryItem("assistant", new string('a', 2000)) }
        };

        var result = await controller.Chat(request, CancellationToken.None);

        Assert.IsType<OkObjectResult>(result.Result);
        Assert.True(service.Called);
    }

    [Fact]
    public async Task Chat_rejectsHistoryContentOverLimit()
    {
        var service = new StubAiChatService();
        var controller = new AiController(service);
        var request = new AiChatRequest
        {
            Message = "Tìm dự án",
            History = new[] { new AiHistoryItem("user", new string('a', 2001)) }
        };

        var result = await controller.Chat(request, CancellationToken.None);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result.Result);
        var error = Assert.IsType<ApiErrorResponse>(badRequest.Value);
        Assert.Contains("history[0].content", error.Errors.Keys);
        Assert.False(service.Called);
    }

    private sealed class StubAiChatService : IAiChatService
    {
        public bool Called { get; private set; }

        public Task<AiChatResponse> ChatAsync(
            AiChatRequest request,
            CancellationToken cancellationToken = default)
        {
            Called = true;
            return Task.FromResult(
                new AiChatResponse("Gợi ý", Array.Empty<AiProjectDto>()));
        }
    }
}
