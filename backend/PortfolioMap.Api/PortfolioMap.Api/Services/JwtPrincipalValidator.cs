using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using PortfolioMap.Api.Data;

namespace PortfolioMap.Api.Services;

public static class JwtPrincipalValidator
{
    public static async Task<bool> IsActiveUserAsync(
        ClaimsPrincipal? principal,
        AppDbContext db,
        CancellationToken cancellationToken = default)
    {
        var userId = principal?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (string.IsNullOrWhiteSpace(userId))
        {
            return false;
        }

        return await db.Users
            .AsNoTracking()
            .AnyAsync(
                user => user.Id == userId && !user.IsLocked,
                cancellationToken);
    }
}
