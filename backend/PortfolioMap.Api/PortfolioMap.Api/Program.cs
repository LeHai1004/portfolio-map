using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using PortfolioMap.Api.Data;
using PortfolioMap.Api.Models;
using PortfolioMap.Api.Services;
using Scalar.AspNetCore;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.RateLimiting;
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

// 1. Kết nối SQL Server (có hỗ trợ kiểu tọa độ geography)
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Chưa cấu hình ConnectionStrings:DefaultConnection");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(connectionString, sql => sql.UseNetTopologySuite()));

var jwtIssuer = builder.Configuration["JwtSettings:Issuer"]
    ?? throw new InvalidOperationException("Chưa cấu hình JwtSettings:Issuer");
var jwtAudience = builder.Configuration["JwtSettings:Audience"]
    ?? throw new InvalidOperationException("Chưa cấu hình JwtSettings:Audience");
var jwtKey = builder.Configuration["JwtSettings:Key"]
    ?? throw new InvalidOperationException("Chưa cấu hình JwtSettings:Key. Hãy đặt biến môi trường JwtSettings__Key.");
if (string.IsNullOrWhiteSpace(jwtKey) ||
    string.Equals(jwtKey.Trim(), "SET_JWT_SECRET", StringComparison.OrdinalIgnoreCase))
{
    throw new InvalidOperationException("JwtSettings:Key vẫn là giá trị mẫu. Hãy cấu hình secret riêng bằng User Secrets hoặc biến môi trường JwtSettings__Key.");
}

var jwtKeyBytes = Encoding.UTF8.GetBytes(jwtKey);
if (jwtKeyBytes.Length < 32)
{
    throw new InvalidOperationException("JwtSettings:Key phải là secret riêng có ít nhất 32 byte.");
}

builder.Services
    .AddIdentityCore<AppUser>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = false;
        options.Password.RequireLowercase = false;
        options.Password.RequireUppercase = false;
        options.Password.RequireNonAlphanumeric = false;
    })
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultForbidScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(jwtKeyBytes),
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            NameClaimType = System.Security.Claims.ClaimTypes.NameIdentifier,
            RoleClaimType = System.Security.Claims.ClaimTypes.Role
        };
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
                bool isActive;
                try
                {
                    isActive = await JwtPrincipalValidator.IsActiveUserAsync(
                        context.Principal,
                        db,
                        context.HttpContext.RequestAborted);
                }
                catch (OperationCanceledException) when (context.HttpContext.RequestAborted.IsCancellationRequested)
                {
                    context.Fail("Yêu cầu đã bị hủy");
                    return;
                }

                if (!isActive)
                {
                    context.Fail("Tài khoản không tồn tại hoặc đã bị khóa");
                }
            },
            OnChallenge = async context =>
            {
                context.HandleResponse();
                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsJsonAsync(new
                {
                    message = "Chưa đăng nhập hoặc token không hợp lệ",
                    errors = new { }
                });
            },
            OnForbidden = async context =>
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsJsonAsync(new
                {
                    message = "Bạn không có quyền truy cập",
                    errors = new { }
                });
            }
        };
    });

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IProjectsService, ProjectsService>();
builder.Services.AddScoped<ICompaniesService, CompaniesService>();
builder.Services.AddScoped<ISavedProjectsService, SavedProjectsService>();
builder.Services.AddScoped<IContactsService, ContactsService>();
builder.Services.AddScoped<IInteractionService, InteractionService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IMapService, MapService>();
builder.Services.AddScoped<IProjectSearchService, ProjectSearchService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddHttpClient<IAiChatService, AiChatService>(client =>
    client.Timeout = TimeSpan.FromSeconds(20));
builder.Services.AddHttpClient<IAiSearchService, AiSearchService>(client =>
    client.Timeout = Timeout.InfiniteTimeSpan);
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(options =>
{
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
    {
        var path = context.Request.Path.Value;
        var isAiPost = string.Equals(context.Request.Method, "POST", StringComparison.OrdinalIgnoreCase) &&
            (string.Equals(path, "/api/ai/chat", StringComparison.OrdinalIgnoreCase) ||
             string.Equals(path, "/api/ai/search", StringComparison.OrdinalIgnoreCase));

        if (!isAiPost)
        {
            return RateLimitPartition.GetNoLimiter("not-ai");
        }

        var ipAddress = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(ipAddress, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 20,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
            AutoReplenishment = true
        });
    });
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, cancellationToken) =>
    {
        context.HttpContext.Response.ContentType = "application/json";
        await context.HttpContext.Response.WriteAsJsonAsync(new
        {
            message = "Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau.",
            errors = new { }
        }, cancellationToken);
    };
});

// 2. CORS: cho phép giao diện React (cổng 5173) gọi API
const string CorsPolicy = "FrontendDev";
builder.Services.AddCors(options =>
{
    options.AddPolicy(CorsPolicy, policy =>
        policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173")
              .AllowAnyHeader()
              .AllowAnyMethod());
});

builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var errors = context.ModelState
                .Where(e => e.Value is { Errors.Count: > 0 })
                .SelectMany(e => e.Value!.Errors.Select(error => new
                {
                    Key = ToCamelCaseFieldPath(e.Key),
                    Message = string.IsNullOrEmpty(error.ErrorMessage)
                        ? "Giá trị không hợp lệ"
                        : error.ErrorMessage
                }))
                .GroupBy(error => error.Key)
                .ToDictionary(
                    group => group.Key,
                    group => group.Select(error => error.Message).ToArray());

            return new BadRequestObjectResult(new { message = "Dữ liệu không hợp lệ", errors });
        };
    });
builder.Services.AddOpenApi();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
    foreach (var role in new[] { "Student", "Company", "Admin" })
    {
        if (await roleManager.RoleExistsAsync(role))
        {
            continue;
        }

        var result = await roleManager.CreateAsync(new IdentityRole(role));
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(error => error.Description));
            throw new InvalidOperationException($"Không thể tạo role '{role}': {errors}");
        }
    }
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();   // trang xem và thử API: /scalar/v1
}

app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseRouting();
app.UseCors(CorsPolicy);
app.UseStaticFiles();
app.UseRateLimiter();
// Ignore request-abort cancellation; let all other exceptions flow as before.
app.Use(async (context, next) =>
{
    try
    {
        await next();
    }
    catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
    {
        if (!context.Response.HasStarted)
        {
            context.Response.StatusCode = 499;
        }
    }
});
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

static string ToCamelCaseFieldPath(string key)
{
    var fieldPath = key.StartsWith("$.", StringComparison.Ordinal) ? key[2..] : key;
    return string.Join(
        ".",
        fieldPath.Split('.').Select(segment => JsonNamingPolicy.CamelCase.ConvertName(segment)));
}
