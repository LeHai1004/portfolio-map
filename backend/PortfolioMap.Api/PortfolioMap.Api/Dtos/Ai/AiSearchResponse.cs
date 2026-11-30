using PortfolioMap.Api.Dtos.Projects;

namespace PortfolioMap.Api.Dtos.Ai;

public sealed record AiSearchResponse(
    string Keyword,
    IReadOnlyList<ProjectType> Types,
    IReadOnlyList<int> TagIds,
    int? UniversityId);
