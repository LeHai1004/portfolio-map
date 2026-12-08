using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using PortfolioMap.Api.Data;
using PortfolioMap.Api.Dtos.Common;
using PortfolioMap.Api.Dtos.Projects;
using PortfolioMap.Api.Dtos.Search;

namespace PortfolioMap.Api.Services;

public sealed class ProjectSearchService : IProjectSearchService
{
    private const int MaxNearbyProjects = 100;
    private readonly AppDbContext _db;

    public ProjectSearchService(AppDbContext db) => _db = db;

    public async Task<PagedResult<ProjectSummaryDto>> SearchAsync(
        ProjectSearchQuery query,
        IReadOnlyCollection<ProjectType> types,
        bool sortByViews,
        CancellationToken ct = default)
    {
        var projects = _db.Projects
            .AsNoTracking()
            .Where(project => project.Status == "Active");

        if (!string.IsNullOrWhiteSpace(query.Keyword))
        {
            var keyword = query.Keyword.Trim();
            projects = projects.Where(project =>
                project.Title.Contains(keyword) ||
                (project.Description != null &&
                 project.Description.Contains(keyword)));
        }

        if (types.Count > 0)
        {
            var typeNames = types.Select(item => item.ToString()).ToArray();
            projects = projects.Where(project => typeNames.Contains(project.Type));
        }

        var tagIds = (query.TagIds ?? Array.Empty<int>())
            .Concat(query.Tag.HasValue ? new[] { query.Tag.Value } : Array.Empty<int>())
            .Distinct()
            .ToArray();
        if (tagIds.Length > 0)
        {
            projects = projects.Where(project =>
                project.ProjectTags.Any(projectTag => tagIds.Contains(projectTag.TagId)));
        }

        if (query.UniversityId.HasValue)
        {
            var universityId = query.UniversityId.Value;
            projects = projects.Where(project =>
                project.UniversityId == universityId);
        }

        if (query.MinLat.HasValue)
        {
            projects = projects.Where(project =>
                project.Latitude >= query.MinLat.Value &&
                project.Latitude <= query.MaxLat!.Value &&
                project.Longitude >= query.MinLng!.Value &&
                project.Longitude <= query.MaxLng!.Value);
        }

        var totalItems = await projects.CountAsync(ct);
        var orderedProjects = sortByViews
            ? projects.OrderByDescending(project => project.ViewCount)
                .ThenByDescending(project => project.Id)
            : projects.OrderByDescending(project => project.CreatedAt)
                .ThenByDescending(project => project.Id);

        var offset = (long)(query.Page - 1) * query.PageSize;
        var rows = offset >= totalItems
            ? new List<ProjectSummaryDto>()
            : await orderedProjects
                .Skip((int)offset)
                .Take(query.PageSize)
                .Select(project => new ProjectSummaryDto(
                    project.Id,
                    project.Title,
                    Enum.Parse<ProjectType>(project.Type, ignoreCase: true),
                    project.ThumbnailUrl,
                    project.Latitude,
                    project.Longitude,
                    project.CreatedAt))
                .ToListAsync(ct);

        return new PagedResult<ProjectSummaryDto>(
            rows,
            query.Page,
            query.PageSize,
            totalItems);
    }

    public async Task<IReadOnlyList<NearbyProjectDto>> GetNearbyAsync(
        double lat,
        double lng,
        double radiusKm,
        CancellationToken ct = default)
    {
        var point = new Point(lng, lat) { SRID = 4326 };
        var maxDistanceMeters = radiusKm * 1000;

        return await _db.Projects
            .AsNoTracking()
            .Where(project => project.Status == "Active")
            .Select(project => new
            {
                project.Id,
                project.Title,
                project.Type,
                project.ThumbnailUrl,
                project.Latitude,
                project.Longitude,
                project.CreatedAt,
                DistanceMeters = project.Location.Distance(point),
            })
            .Where(project => project.DistanceMeters <= maxDistanceMeters)
            .OrderBy(project => project.DistanceMeters)
            .ThenBy(project => project.Id)
            .Take(MaxNearbyProjects)
            .Select(project => new NearbyProjectDto(
                project.Id,
                project.Title,
                Enum.Parse<ProjectType>(project.Type, ignoreCase: true),
                project.ThumbnailUrl,
                project.Latitude,
                project.Longitude,
                project.CreatedAt,
                Math.Round(project.DistanceMeters / 1000, 2)))
            .ToListAsync(ct);
    }
}
