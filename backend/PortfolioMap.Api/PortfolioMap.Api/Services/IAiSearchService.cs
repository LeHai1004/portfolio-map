using PortfolioMap.Api.Dtos.Ai;

namespace PortfolioMap.Api.Services;

public interface IAiSearchService
{
    Task<AiSearchResponse> SearchAsync(
        string query,
        CancellationToken cancellationToken = default);
}
