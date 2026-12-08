using Microsoft.AspNetCore.Mvc;
using PortfolioMap.Api.Dtos.Common;
using PortfolioMap.Api.Dtos.Projects;
using PortfolioMap.Api.Dtos.Search;
using PortfolioMap.Api.Services;

namespace PortfolioMap.Api.Controllers;

[ApiController]
[Route("api/projects")]
public class ProjectSearchController : ControllerBase
{
    private const string InvalidTypeMessage = "Loại dự án không hợp lệ. Chỉ nhận: Web, Mobile, Game, AI, Other";
    private readonly IProjectSearchService _search;

    public ProjectSearchController(IProjectSearchService search) => _search = search;

    /// <summary>Tìm và lọc dự án.</summary>
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<ProjectSummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PagedResult<ProjectSummaryDto>>> Search(
        [FromQuery] ProjectSearchQuery query,
        CancellationToken cancellationToken)
    {
        var errors = new Dictionary<string, string[]>();

        var types = new HashSet<ProjectType>();
        if (!string.IsNullOrWhiteSpace(query.Type))
        {
            AddTypeFilter(query.Type, "type", types, errors);
        }

        if (query.Types is { Length: > 0 })
        {
            foreach (var requestedType in query.Types)
            {
                AddTypeFilter(requestedType, "types", types, errors);
            }
        }

        var sort = string.IsNullOrWhiteSpace(query.Sort) ? "newest" : query.Sort.Trim().ToLowerInvariant();
        if (sort != "newest" && sort != "views")
            errors["sort"] = new[] { "sort chỉ nhận: newest, views" };

        var hasViewport = query.MinLat.HasValue || query.MaxLat.HasValue ||
                          query.MinLng.HasValue || query.MaxLng.HasValue;
        var hasCompleteViewport = query.MinLat.HasValue && query.MaxLat.HasValue &&
                                  query.MinLng.HasValue && query.MaxLng.HasValue;
        if (hasViewport && !hasCompleteViewport)
        {
            errors["viewport"] = new[] { "Cần gửi đủ minLat, maxLat, minLng và maxLng" };
        }

        if (hasCompleteViewport)
        {
            ValidateCoordinate(query.MinLat!.Value, -90, 90, "minLat", errors);
            ValidateCoordinate(query.MaxLat!.Value, -90, 90, "maxLat", errors);
            ValidateCoordinate(query.MinLng!.Value, -180, 180, "minLng", errors);
            ValidateCoordinate(query.MaxLng!.Value, -180, 180, "maxLng", errors);
            if (query.MinLat > query.MaxLat)
                errors["minLat"] = new[] { "minLat không được lớn hơn maxLat" };
            if (query.MinLng > query.MaxLng)
                errors["minLng"] = new[] { "minLng không được lớn hơn maxLng" };
        }

        if (query.Tag is <= 0 ||
            query.TagIds?.Any(tagId => tagId <= 0) == true)
            errors["tagIds"] = new[] { "Tag phải là số nguyên dương" };

        if (query.UniversityId is <= 0)
            errors["universityId"] = new[] { "UniversityId phải là số nguyên dương" };

        if (query.Page < 1)
            errors["page"] = new[] { "page phải từ 1 trở lên" };
        var maxPageSize = hasCompleteViewport ? 500 : 50;
        if (query.PageSize < 1 || query.PageSize > maxPageSize)
            errors["pageSize"] = new[] { $"pageSize phải từ 1 đến {maxPageSize}" };

        if (errors.Count > 0) return BadRequest(ErrorBody(errors));

        var results = await _search.SearchAsync(
            query, types, sort == "views", cancellationToken);
        return Ok(results);
    }

    /// <summary>Tìm dự án trong bán kính, gần đến xa, tối đa 100.</summary>
    [HttpGet("nearby")]
    [ProducesResponseType(typeof(IReadOnlyList<NearbyProjectDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<NearbyProjectDto>>> Nearby(
        [FromQuery] double? lat,
        [FromQuery] double? lng,
        [FromQuery] double radiusKm = 5,
        CancellationToken cancellationToken = default)
    {
        var errors = new Dictionary<string, string[]>();

        if (lat is null) errors["lat"] = new[] { "Thiếu lat" };
        else if (double.IsNaN(lat.Value) || lat < -90 || lat > 90)
            errors["lat"] = new[] { "lat phải từ -90 đến 90" };

        if (lng is null) errors["lng"] = new[] { "Thiếu lng" };
        else if (double.IsNaN(lng.Value) || lng < -180 || lng > 180)
            errors["lng"] = new[] { "lng phải từ -180 đến 180" };

        if (double.IsNaN(radiusKm) || radiusKm <= 0 || radiusKm > 50)
            errors["radiusKm"] = new[] { "radiusKm phải lớn hơn 0 và tối đa 50" };

        if (errors.Count > 0) return BadRequest(ErrorBody(errors));

        var results = await _search.GetNearbyAsync(
            lat!.Value, lng!.Value, radiusKm, cancellationToken);
        return Ok(results);
    }

    private static object ErrorBody(Dictionary<string, string[]> errors) => new
    {
        message = errors.Count == 1 ? errors.Values.First()[0] : "Dữ liệu không hợp lệ.",
        errors
    };

    private static void AddTypeFilter(
        string? value,
        string field,
        HashSet<ProjectType> types,
        Dictionary<string, string[]> errors)
    {
        var name = Enum.GetNames<ProjectType>()
            .FirstOrDefault(item =>
                item.Equals(value?.Trim(), StringComparison.OrdinalIgnoreCase));
        if (name is null)
        {
            errors[field] = new[] { InvalidTypeMessage };
            return;
        }

        types.Add(Enum.Parse<ProjectType>(name));
    }

    private static void ValidateCoordinate(
        double value,
        double min,
        double max,
        string field,
        Dictionary<string, string[]> errors)
    {
        if (!double.IsFinite(value) || value < min || value > max)
            errors[field] = new[] { $"{field} phải từ {min} đến {max}" };
    }
}