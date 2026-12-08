using System.Linq.Expressions;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using PortfolioMap.Api.Data;
using PortfolioMap.Api.Dtos.Common;
using PortfolioMap.Api.Dtos.Projects;
using PortfolioMap.Api.Dtos.Search;
using PortfolioMap.Api.Models;

namespace PortfolioMap.Api.Services;

public sealed class ProjectSearchService : IProjectSearchService
{
    private const int MaxNearbyProjects = 100;
    private static readonly HashSet<string> KeywordStopWords = new(StringComparer.OrdinalIgnoreCase)
    {
        "dự", "án", "app", "nào", "hay", "ạ", "cho", "tôi", "về", "của",
        "các", "những", "tìm", "muốn", "xem"
    };
    private readonly AppDbContext _db;

    public ProjectSearchService(AppDbContext db) => _db = db;

    public async Task<PagedResult<ProjectSummaryDto>> SearchAsync(
        ProjectSearchQuery query,
        ProjectType? type,
        bool sortByViews,
        CancellationToken ct = default)
    {
        var projects = _db.Projects
            .AsNoTracking()
            .Where(project => project.Status == "Active");

        var keywordTerms = SplitKeyword(query.Keyword);
        if (keywordTerms.Length > 0)
            projects = projects.Where(BuildKeywordPredicate(keywordTerms));

        if (type.HasValue)
        {
            var typeName = type.Value.ToString();
            projects = projects.Where(project => project.Type == typeName);
        }

        if (query.Tag.HasValue)
        {
            var tagId = query.Tag.Value;
            projects = projects.Where(project =>
                project.ProjectTags.Any(projectTag => projectTag.TagId == tagId));
        }

        if (query.UniversityId.HasValue)
        {
            var universityId = query.UniversityId.Value;
            projects = projects.Where(project =>
                project.UniversityId == universityId);
        }

        if (!string.IsNullOrWhiteSpace(query.OwnerId))
        {
            projects = projects.Where(project => project.OwnerId == query.OwnerId);
        }

        var totalItems = await projects.CountAsync(ct);
        IOrderedQueryable<Project> orderedProjects;
        if (keywordTerms.Length > 0)
        {
            orderedProjects = projects.OrderByDescending(BuildKeywordScore(keywordTerms));
            orderedProjects = sortByViews
                ? orderedProjects.ThenByDescending(project => project.ViewCount)
                    .ThenByDescending(project => project.Id)
                : orderedProjects.ThenByDescending(project => project.CreatedAt)
                    .ThenByDescending(project => project.Id);
        }
        else
        {
            orderedProjects = sortByViews
                ? projects.OrderByDescending(project => project.ViewCount)
                    .ThenByDescending(project => project.Id)
                : projects.OrderByDescending(project => project.CreatedAt)
                    .ThenByDescending(project => project.Id);
        }

        var rows = await orderedProjects
            .Skip((query.Page - 1) * query.PageSize)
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

    private static string[] SplitKeyword(string? keyword) =>
        string.IsNullOrWhiteSpace(keyword)
            ? Array.Empty<string>()
            : Regex.Split(keyword.Trim(), @"[^\p{L}\p{N}]+")
                .Where(term => term.Length > 0 && !KeywordStopWords.Contains(term))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToArray();

    private static Expression<Func<Project, bool>> BuildKeywordPredicate(
        IReadOnlyList<string> terms)
    {
        var parameter = Expression.Parameter(typeof(Project), "project");
        Expression? combined = null;
        foreach (var predicate in terms.Select(CreateTermPredicate))
        {
            var body = new ReplaceParameterVisitor(predicate.Parameters[0], parameter)
                .Visit(predicate.Body)!;
            combined = combined is null ? body : Expression.OrElse(combined, body);
        }

        return Expression.Lambda<Func<Project, bool>>(combined!, parameter);
    }

    private static Expression<Func<Project, int>> BuildKeywordScore(
        IReadOnlyList<string> terms)
    {
        var parameter = Expression.Parameter(typeof(Project), "project");
        Expression score = Expression.Constant(0);
        foreach (var predicate in terms.Select(CreateTermPredicate))
        {
            var body = new ReplaceParameterVisitor(predicate.Parameters[0], parameter)
                .Visit(predicate.Body)!;
            score = Expression.Add(score, Expression.Condition(
                body,
                Expression.Constant(1),
                Expression.Constant(0)));
        }

        return Expression.Lambda<Func<Project, int>>(score, parameter);
    }

    private static Expression<Func<Project, bool>> CreateTermPredicate(string term) =>
        project => project.Title.Contains(term) ||
            (project.Description != null && project.Description.Contains(term)) ||
            project.ProjectTags.Any(projectTag =>
                projectTag.Tag != null && projectTag.Tag.Name.Contains(term));

    private sealed class ReplaceParameterVisitor(ParameterExpression source, ParameterExpression target)
        : ExpressionVisitor
    {
        protected override Expression VisitParameter(ParameterExpression node) =>
            node == source ? target : base.VisitParameter(node);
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
