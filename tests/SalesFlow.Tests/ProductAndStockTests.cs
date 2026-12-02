using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Modules.Categories;
using SalesFlow.Api.Modules.Products;
using SalesFlow.Api.Modules.Stock;

namespace SalesFlow.Tests;

public class ProductAndStockTests
{
    [Theory]
    [InlineData(30, 5, true)]
    [InlineData(30, 30, true)]
    [InlineData(30, 35, false)]
    [InlineData(30, 0, false)]
    [InlineData(30, -5, false)]
    public void CanSell_AppliesQuantityAndStockRules(int stock, int quantity, bool expected)
    {
        var product = new Product { StockQuantity = stock };
        Assert.Equal(expected, product.CanSell(quantity));
    }

    [Fact]
    public async Task CreateProduct_WithInitialStockAndCategory_RegistersEntryAndAudit()
    {
        await using var t = new TestDb();
        await t.AddUserAsync(Roles.Admin);
        CategoryResponse category = await t.Categories.CreateAsync(new CategoryRequest("Capinhas", null));

        ProductResponse product = await t.Products.CreateAsync(
            new CreateProductRequest("Capinha", null, 8m, 20m, InitialStock: 30, CategoryId: category.Id));

        Assert.Equal(30, product.StockQuantity);
        Assert.Equal(12m, product.UnitProfit);
        Assert.Equal("Capinhas", product.CategoryName);

        StockMovement movement = await t.Db.StockMovements.SingleAsync();
        Assert.Equal(StockMovementType.Entry, movement.Type);
        Assert.Equal(30, movement.StockAfter);
        Assert.Contains(t.Db.AuditLogs, a => a.Entity == "Product" && a.EntityId == product.Id && a.Action == "Create");
    }

    [Fact]
    public async Task CreateProduct_UnknownCategory_ThrowsNotFound()
    {
        await using var t = new TestDb();
        await Assert.ThrowsAsync<NotFoundException>(() =>
            t.Products.CreateAsync(new CreateProductRequest("Capinha", null, 8m, 20m, CategoryId: 99)));
    }

    [Fact]
    public async Task DeleteProduct_DeactivatesAndHidesFromList()
    {
        await using var t = new TestDb();
        var product = await t.AddProductAsync();

        await t.Products.DeleteAsync(product.Id);

        Assert.False((await t.Db.Products.FindAsync(product.Id))!.IsActive);
        Assert.Empty((await t.Products.ListAsync(null, null, new PageRequest())).Items);
        await Assert.ThrowsAsync<NotFoundException>(() => t.Products.GetAsync(product.Id));
    }

    [Fact]
    public async Task ListProducts_FiltersBySearchAndCategory()
    {
        await using var t = new TestDb();
        CategoryResponse capinhas = await t.Categories.CreateAsync(new CategoryRequest("Capinhas", null));
        var capinha = await t.AddProductAsync("Capinha de silicone");
        capinha.CategoryId = capinhas.Id;
        await t.AddProductAsync("Película de vidro");
        await t.Db.SaveChangesAsync();

        var bySearch = await t.Products.ListAsync("PELÍ", null, new PageRequest());
        var byCategory = await t.Products.ListAsync(null, capinhas.Id, new PageRequest());

        Assert.Equal("Película de vidro", Assert.Single(bySearch.Items).Name);
        Assert.Equal("Capinha de silicone", Assert.Single(byCategory.Items).Name);
    }

    [Fact]
    public async Task Replenish_IncreasesStockAndRegistersMovement()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync(Roles.Admin);
        var product = await t.AddProductAsync();

        StockMovementResponse movement = await t.Stock.ReplenishAsync(
            new ReplenishStockRequest(product.Id, 10, null), user.Id);

        Assert.Equal(40, product.StockQuantity);
        Assert.Equal(40, movement.StockAfter);
        Assert.Equal("Reposição", movement.Reason);
        Assert.Equal(user.Name, movement.UserName);

        var list = await t.Stock.ListMovementsAsync(
            new StockMovementFilter(product.Id, StockMovementType.Entry), new PageRequest());
        Assert.Single(list.Items);
    }

    [Fact]
    public void PageRequest_ClampsInvalidValues()
    {
        var paging = new PageRequest(page: 0, pageSize: 500);
        Assert.Equal(1, paging.Page);
        Assert.Equal(PageRequest.MaxPageSize, paging.PageSize);
    }
}
