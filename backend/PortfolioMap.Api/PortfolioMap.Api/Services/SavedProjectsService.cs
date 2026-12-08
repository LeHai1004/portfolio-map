using Microsoft.EntityFrameworkCore;
using PortfolioMap.Api.Data;
using PortfolioMap.Api.Dtos.Common;
using PortfolioMap.Api.Dtos.Company;
using PortfolioMap.Api.Dtos.Projects;
using PortfolioMap.Api.Models;
using DtoProjectType = PortfolioMap.Api.Dtos.Projects.ProjectType;

namespace PortfolioMap.Api.Services;

public sealed class SavedProjectsService : ISavedProjectsService
{
    private readonly AppDbContext _db;

    public SavedProjectsService(AppDbContext db) => _db = db;

    public async Task<SavedProjectResult> SaveAsync(
        string userId,
        int projectId,
        CancellationToken ct = default)
    {
        var project = await _db.Projects
            .AsNoTracking()
            .Where(item => item.Id == projectId)
            .Select(item => new { item.Status, item.OwnerId })
            .FirstOrDefaultAsync(ct);
        if (project is null)
        {
            return SavedProjectResult.NotFound(
                "Không tìm thấy dự án");
        }
        if (project.OwnerId == userId)
        {
            return SavedProjectResult.NotFound(
                "Không thể lưu dự án của chính bạn");
        }
        if (string.Equals(project.Status?.ToString(), "Hidden", StringComparison.OrdinalIgnoreCase))
        {
            return SavedProjectResult.NotFound(
                "Không tìm thấy dự án");
        }

        var existingSave = await _db.SavedProjects
            .AsNoTracking()
            .FirstOrDefaultAsync(saved => saved.UserId == userId && saved.ProjectId == projectId, ct);
        if (existingSave is not null)
        {
            return SavedProjectResult.Ok(existingSave.SavedAt);
        }

        var savedAt = DateTime.UtcNow;
        _db.SavedProjects.Add(new SavedProject
        {
            UserId = userId,
            ProjectId = projectId,
            SavedAt = savedAt
        });
        await _db.SaveChangesAsync(ct);
        return SavedProjectResult.Ok(savedAt);
    }

    public async Task<SavedProjectResult> UnsaveAsync(
        string userId,
        int projectId,
        CancellationToken ct = default)
    {
        var saved = await _db.SavedProjects
            .FirstOrDefaultAsync(
                item => item.UserId == userId && item.ProjectId == projectId,
                ct);
        if (saved is null)
        {
            return SavedProjectResult.NotFound(
                "Dự án chưa được lưu");
        }

        _db.SavedProjects.Remove(saved);
        await _db.SaveChangesAsync(ct);
        return SavedProjectResult.Ok();
    }

    public async Task<PagedResult<SavedProjectDto>> GetAsync(
        string userId,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        var query = _db.SavedProjects
            .AsNoTracking()
            .Where(saved => saved.UserId == userId);
        var totalItems = await query.CountAsync(ct);
        var savedItems = await query
            .OrderByDescending(item => item.SavedAt)
            .ThenByDescending(item => item.ProjectId)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Include(item => item.Project)
            .ToListAsync(ct);
        var items = savedItems
            .Where(item => item.Project is not null)
            .Select(item => new SavedProjectDto(
                new ProjectSummaryDto(
                    item.Project!.Id,
                    item.Project.Title,
                    ParseType(item.Project.Type),
                    item.Project.ThumbnailUrl,
                    item.Project.Latitude,
                    item.Project.Longitude,
                    item.Project.CreatedAt),
                item.SavedAt))
            .ToList();

        return new PagedResult<SavedProjectDto>(
            items,
            page,
            pageSize,
            totalItems);
    }

    private static DtoProjectType ParseType(object? raw) =>
        Enum.TryParse<DtoProjectType>(raw?.ToString(), ignoreCase: true, out var type)
            ? type
            : DtoProjectType.Other;
}
