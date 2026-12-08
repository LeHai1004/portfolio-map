using PortfolioMap.Api.Dtos.Projects;

namespace PortfolioMap.Api.Dtos.Ai;

public sealed record AiProjectDto(int ProjectId, string Title, ProjectType Type, string Reason);
