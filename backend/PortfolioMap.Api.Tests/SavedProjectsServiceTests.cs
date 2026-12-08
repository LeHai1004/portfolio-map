using Microsoft.EntityFrameworkCore;
using NetTopologySuite.Geometries;
using PortfolioMap.Api.Data;
using PortfolioMap.Api.Models;
using PortfolioMap.Api.Services;

namespace PortfolioMap.Api.Tests;

public sealed class SavedProjectsServiceTests
{
    [Fact]
    public async Task IsSavedAsync_reportsStatusForTheRequestedCompanyAndProject()
    {
        await using var db = CreateDbContext();
        db.Users.AddRange(
            new AppUser { Id = "company-1" },
            new AppUser { Id = "student-1" });
        db.Projects.Add(new Project
        {
            Id = 1,
            OwnerId = "student-1",
            Title = "Portfolio",
            Location = new Point(0, 0) { SRID = 4326 }
        });
        db.SavedProjects.Add(new SavedProject
        {
            UserId = "company-1",
            ProjectId = 1
        });
        await db.SaveChangesAsync();

        var service = new SavedProjectsService(db);

        Assert.True(await service.IsSavedAsync("company-1", 1));
        Assert.False(await service.IsSavedAsync("company-2", 1));
        Assert.False(await service.IsSavedAsync("company-1", 2));
    }

    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        return new AppDbContext(options);
    }
}
