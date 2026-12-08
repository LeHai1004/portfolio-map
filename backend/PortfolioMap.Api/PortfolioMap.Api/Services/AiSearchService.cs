using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using PortfolioMap.Api.Data;
using PortfolioMap.Api.Dtos.Ai;
using PortfolioMap.Api.Dtos.Projects;

namespace PortfolioMap.Api.Services;

public sealed class AiSearchService : IAiSearchService
{
    private static readonly TimeSpan RequestTimeout = TimeSpan.FromSeconds(10);
    private const string GeminiEndpoint =
        "https://generativelanguage.googleapis.com/v1beta/models/{0}:generateContent";

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private static readonly HashSet<string> ValidTypeNames = new(
        Enum.GetNames<ProjectType>(),
        StringComparer.OrdinalIgnoreCase);

    private readonly AppDbContext _db;
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AiSearchService> _logger;

    public AiSearchService(
        AppDbContext db,
        HttpClient httpClient,
        IConfiguration configuration,
        ILogger<AiSearchService> logger)
    {
        _db = db;
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<AiSearchResponse> SearchAsync(
        string query,
        CancellationToken cancellationToken = default)
    {
        var apiKey = _configuration["Gemini:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            _logger.LogWarning("AI search API key is not configured.");
            return CreateFallback();
        }

        var model = _configuration["Gemini:Model"];
        if (string.IsNullOrWhiteSpace(model))
        {
            model = "gemini-2.0-flash";
        }

        var tags = await _db.Tags
            .AsNoTracking()
            .OrderBy(tag => tag.Id)
            .Select(tag => new { tag.Id, tag.Name })
            .ToListAsync(cancellationToken);
        var universities = await _db.Universities
            .AsNoTracking()
            .OrderBy(university => university.Id)
            .Select(university => new { university.Id, university.Name })
            .ToListAsync(cancellationToken);

        var tagContext = string.Join(
            Environment.NewLine,
            tags.Select(tag => $"{tag.Id} | {tag.Name}"));
        var universityContext = string.Join(
            Environment.NewLine,
            universities.Select(university => $"{university.Id} | {university.Name}"));

        var systemInstruction =
            "Bạn là bộ chuyển câu hỏi tự nhiên thành bộ lọc tìm kiếm dự án. " +
            "Chỉ trả về một JSON object hợp lệ, không markdown, không giải thích. " +
            "Schema: {\"keyword\":\"...\",\"types\":[\"Web|Mobile|Game|AI|Other\"],\"tagIds\":[1],\"universityId\":1}. " +
            "types chỉ được dùng các giá trị Web, Mobile, Game, AI, Other. " +
            "tagIds và universityId chỉ được chọn trong danh sách ID cung cấp. " +
            "Nếu không chắc chắn, để types=[], tagIds=[] và universityId=null. " +
            "keyword chỉ chứa danh từ quan trọng nêu trong câu hỏi, không giữ từ cảm thán hoặc từ đánh giá như 'hay', 'tốt', 'đẹp'. " +
            "Nếu câu hỏi chỉ nêu loại dự án hoặc tag công nghệ thì keyword phải là chuỗi rỗng. " +
            "Không tự thêm từ không có trong câu hỏi; keyword không vượt quá 300 ký tự.";

        var prompt =
            $"Câu hỏi người dùng: {query}{Environment.NewLine}{Environment.NewLine}" +
            $"Danh sách tag hợp lệ (id | name):{Environment.NewLine}" +
            (tagContext.Length == 0 ? "(Không có tag)" : tagContext) +
            $"{Environment.NewLine}{Environment.NewLine}" +
            $"Danh sách trường hợp lệ (id | name):{Environment.NewLine}" +
            (universityContext.Length == 0 ? "(Không có trường)" : universityContext);

        var geminiRequest = new GeminiRequest(
            new GeminiSystemInstruction(
                new[] { new GeminiRequestPart(systemInstruction) }),
            new[]
            {
                new GeminiRequestContent(
                    "user",
                    new[] { new GeminiRequestPart(prompt) })
            },
            new GeminiGenerationConfig("application/json"));

        using var timeoutSource = new CancellationTokenSource(RequestTimeout);
        using var linkedSource = CancellationTokenSource.CreateLinkedTokenSource(
            cancellationToken,
            timeoutSource.Token);

        try
        {
            var endpoint = string.Format(
                System.Globalization.CultureInfo.InvariantCulture,
                GeminiEndpoint,
                Uri.EscapeDataString(model.Trim()));
            using var httpRequest = new HttpRequestMessage(HttpMethod.Post, endpoint);
            httpRequest.Headers.TryAddWithoutValidation("x-goog-api-key", apiKey);
            httpRequest.Content = JsonContent.Create(geminiRequest, options: JsonOptions);

            using var response = await _httpClient.SendAsync(
                httpRequest,
                linkedSource.Token);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "AI search provider returned HTTP status {StatusCode}.",
                    (int)response.StatusCode);
                return CreateFallback();
            }

            var geminiResponse = await response.Content.ReadFromJsonAsync<GeminiResponse>(
                JsonOptions,
                linkedSource.Token);
            var text = geminiResponse?.Candidates?
                .SelectMany(candidate => candidate?.Content?.Parts is { Count: > 0 } parts
                    ? parts
                    : Enumerable.Empty<GeminiResponsePart>())
                .Select(part => part?.Text)
                .FirstOrDefault(value => !string.IsNullOrWhiteSpace(value));

            if (string.IsNullOrWhiteSpace(text))
            {
                return CreateFallback();
            }

            var parsed = DeserializeFilter(text);
            if (parsed is null)
            {
                return CreateFallback();
            }

            var validTagIds = tags.Select(tag => tag.Id).ToHashSet();
            var validUniversityIds = universities.Select(university => university.Id).ToHashSet();

            var types = (parsed.Types is { } parsedTypes
                    ? parsedTypes
                    : new List<string>())
                .Where(type => ValidTypeNames.Contains(type))
                .Select(type => Enum.Parse<ProjectType>(
                    Enum.GetNames<ProjectType>()
                        .First(name => name.Equals(type, StringComparison.OrdinalIgnoreCase))))
                .Distinct()
                .ToArray();

            var tagIds = (parsed.TagIds is { } parsedTagIds
                    ? parsedTagIds
                    : new List<int>())
                .Where(validTagIds.Contains)
                .Distinct()
                .ToArray();

            var universityId = parsed.UniversityId.HasValue &&
                              validUniversityIds.Contains(parsed.UniversityId.Value)
                ? parsed.UniversityId
                : null;

            var keyword = parsed.Keyword?.Trim() ?? string.Empty;
            if (keyword.Length > 300)
            {
                keyword = keyword[..300];
            }

            return new AiSearchResponse(keyword, types, tagIds, universityId);
        }
        catch (OperationCanceledException exception) when (
            !cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(exception, "AI search provider request timed out.");
            return CreateFallback();
        }
        catch (OperationCanceledException) when (
            cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (HttpRequestException exception)
        {
            _logger.LogError(exception, "AI search provider request failed.");
            return CreateFallback();
        }
        catch (JsonException exception)
        {
            _logger.LogError(exception, "AI search provider returned invalid JSON.");
            return CreateFallback();
        }
    }

    private static AiFilterJson? DeserializeFilter(string text)
    {
        var json = text.Trim();
        if (json.StartsWith("```", StringComparison.Ordinal))
        {
            var firstBrace = json.IndexOf('{');
            var lastBrace = json.LastIndexOf('}');
            if (firstBrace >= 0 && lastBrace > firstBrace)
            {
                json = json[firstBrace..(lastBrace + 1)];
            }
        }

        return JsonSerializer.Deserialize<AiFilterJson>(json, JsonOptions);
    }

    private static AiSearchResponse CreateFallback() =>
        new(
            string.Empty,
            Array.Empty<ProjectType>(),
            Array.Empty<int>(),
            null);

    private sealed record GeminiRequest(
        GeminiSystemInstruction SystemInstruction,
        IReadOnlyList<GeminiRequestContent> Contents,
        GeminiGenerationConfig GenerationConfig);

    private sealed record GeminiSystemInstruction(
        IReadOnlyList<GeminiRequestPart> Parts);

    private sealed record GeminiRequestContent(
        string Role,
        IReadOnlyList<GeminiRequestPart> Parts);

    private sealed record GeminiRequestPart(string Text);

    private sealed record GeminiGenerationConfig(string ResponseMimeType);

    private sealed class GeminiResponse
    {
        public GeminiResponse()
        {
        }

        public List<GeminiCandidate>? Candidates { get; init; }
    }

    private sealed class GeminiCandidate
    {
        public GeminiCandidate()
        {
        }

        public GeminiResponseContent? Content { get; init; }
    }

    private sealed class GeminiResponseContent
    {
        public GeminiResponseContent()
        {
        }

        public List<GeminiResponsePart>? Parts { get; init; }
    }

    private sealed class GeminiResponsePart
    {
        public GeminiResponsePart()
        {
        }

        public string? Text { get; init; }
    }

    private sealed class AiFilterJson
    {
        public string? Keyword { get; init; }
        public List<string>? Types { get; init; }
        public List<int>? TagIds { get; init; }
        public int? UniversityId { get; init; }
    }
}
