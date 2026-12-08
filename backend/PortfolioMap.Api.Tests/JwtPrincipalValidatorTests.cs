using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using PortfolioMap.Api.Data;
using PortfolioMap.Api.Models;
using PortfolioMap.Api.Services;

namespace PortfolioMap.Api.Tests;

public sealed class JwtPrincipalValidatorTests
{
    [Theory]
    [InlineData(false, true)]
    [InlineData(true, false)]
    public async Task IsActiveUserAsync_usesCurrentLockState(
        bool isLocked,
        bool expected)
    {
        await using var db = CreateDbContext();
        db.Users.Add(new AppUser { Id = "user-1", IsLocked = isLocked });
        await db.SaveChangesAsync();

        var principal = CreatePrincipal("user-1");

        var result = await JwtPrincipalValidator.IsActiveUserAsync(principal, db);

        Assert.Equal(expected, result);
    }

    [Fact]
    public async Task IsActiveUserAsync_rejectsMissingUserAndMissingIdentity()
    {
        await using var db = CreateDbContext();

        Assert.False(await JwtPrincipalValidator.IsActiveUserAsync(
            CreatePrincipal("deleted-user"),
            db));
        Assert.False(await JwtPrincipalValidator.IsActiveUserAsync(
            new ClaimsPrincipal(new ClaimsIdentity()),
            db));
    }

    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }

    private static ClaimsPrincipal CreatePrincipal(string userId) =>
        new(new ClaimsIdentity(
            new[] { new Claim(ClaimTypes.NameIdentifier, userId) },
            authenticationType: "test"));
}
