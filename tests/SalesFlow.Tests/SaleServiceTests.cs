using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Modules.Audit;
using SalesFlow.Api.Modules.Customers;
using SalesFlow.Api.Modules.Sales;
using SalesFlow.Api.Modules.Stock;

namespace SalesFlow.Tests;

public class SaleServiceTests
{
    private static CreateSaleRequest Sale(int productId, int quantity, int? customerId = null)
        => new([new SaleItemRequest(productId, quantity)], customerId);

    // Os mesmos cenários do Desafio 01, agora como testes automatizados.
    [Theory]
    [InlineData(5, 100, 40, 60, 25)]
    [InlineData(10, 200, 80, 120, 20)]
    [InlineData(30, 600, 240, 360, 0)]
    public async Task Create_ValidQuantity_CalculatesTotalsAndUpdatesStock(
        int quantity, decimal total, decimal cost, decimal profit, int stockAfter)
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();

        SaleResponse sale = await t.Sales.CreateAsync(Sale(product.Id, quantity), user.Id);

        Assert.Equal(total, sale.TotalAmount);
        Assert.Equal(cost, sale.TotalCost);
        Assert.Equal(profit, sale.GrossProfit);
        Assert.Equal(SaleStatus.Completed, sale.Status);
        Assert.Equal(stockAfter, (await t.Db.Products.FindAsync(product.Id))!.StockQuantity);
    }

    [Fact]
    public async Task Create_InsufficientStock_ThrowsAndKeepsStock()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();

        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            t.Sales.CreateAsync(Sale(product.Id, 35), user.Id));

        Assert.Contains("Estoque insuficiente", ex.Message);
        Assert.Equal(30, product.StockQuantity);
        Assert.Empty(t.Db.Sales);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public async Task Create_InvalidQuantity_Throws(int quantity)
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();

        await Assert.ThrowsAsync<BusinessRuleException>(() => t.Sales.CreateAsync(Sale(product.Id, quantity), user.Id));
        Assert.Equal(30, product.StockQuantity);
    }

    [Fact]
    public async Task Create_MultipleProducts_SumsTotalsAndRegistersMovements()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var capinha = await t.AddProductAsync();
        var pelicula = await t.AddProductAsync("Película", cost: 3.50m, price: 15m, stock: 50);

        SaleResponse sale = await t.Sales.CreateAsync(new CreateSaleRequest(
        [
            new SaleItemRequest(capinha.Id, 2),   // 40,00 (custo 16,00)
            new SaleItemRequest(pelicula.Id, 3)   // 45,00 (custo 10,50)
        ]), user.Id);

        Assert.Equal(85m, sale.TotalAmount);
        Assert.Equal(26.50m, sale.TotalCost);
        Assert.Equal(58.50m, sale.GrossProfit);
        Assert.Equal(2, sale.Items.Count);

        List<StockMovement> movements = await t.Db.StockMovements.ToListAsync();
        Assert.Equal(2, movements.Count);
        Assert.All(movements, m => Assert.Equal(StockMovementType.Exit, m.Type));
        Assert.All(movements, m => Assert.Equal(sale.Id, m.SaleId));
    }

    [Fact]
    public async Task Create_DuplicatedProduct_MergesQuantities()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();

        SaleResponse sale = await t.Sales.CreateAsync(new CreateSaleRequest(
            [new SaleItemRequest(product.Id, 2), new SaleItemRequest(product.Id, 3)]), user.Id);

        SaleItemResponse item = Assert.Single(sale.Items);
        Assert.Equal(5, item.Quantity);
        Assert.Equal(25, product.StockQuantity);
    }

    [Fact]
    public async Task Create_DuplicatedProductExceedingStock_Throws()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();

        // 20 + 20 = 40 > 30: cada linha sozinha passaria, mas a soma não
        await Assert.ThrowsAsync<BusinessRuleException>(() => t.Sales.CreateAsync(new CreateSaleRequest(
            [new SaleItemRequest(product.Id, 20), new SaleItemRequest(product.Id, 20)]), user.Id));
    }

    [Fact]
    public async Task Create_UnknownOrInactiveProduct_ThrowsNotFound()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();
        product.IsActive = false;
        await t.Db.SaveChangesAsync();

        await Assert.ThrowsAsync<NotFoundException>(() => t.Sales.CreateAsync(Sale(product.Id, 1), user.Id));
        await Assert.ThrowsAsync<NotFoundException>(() => t.Sales.CreateAsync(Sale(999, 1), user.Id));
    }

    [Fact]
    public async Task Create_KeepsPriceAtTimeOfSale()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();

        SaleResponse sale = await t.Sales.CreateAsync(Sale(product.Id, 1), user.Id);

        product.SalePrice = 50m; // aumento de preço depois da venda
        await t.Db.SaveChangesAsync();

        SaleResponse loaded = await t.Sales.GetAsync(sale.Id);
        Assert.Equal(20m, loaded.Items[0].UnitPrice);
        Assert.Equal(20m, loaded.TotalAmount);
    }

    [Fact]
    public async Task Create_WithCustomer_LinksCustomerAndAudits()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();
        CustomerResponse customer = await t.Customers.CreateAsync(new CustomerRequest("Maria", null, null, null));

        SaleResponse sale = await t.Sales.CreateAsync(Sale(product.Id, 2, customer.Id), user.Id);

        Assert.Equal(customer.Id, sale.CustomerId);
        Assert.Equal("Maria", sale.CustomerName);
        Assert.Contains(t.Db.AuditLogs, a => a.Entity == AuditEntities.Sale && a.EntityId == sale.Id);
    }

    [Fact]
    public async Task Create_UnknownCustomer_ThrowsNotFound()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();

        await Assert.ThrowsAsync<NotFoundException>(() => t.Sales.CreateAsync(Sale(product.Id, 1, 999), user.Id));
        Assert.Equal(30, product.StockQuantity);
    }

    [Fact]
    public async Task Cancel_RestoresStockAndRegistersEntry()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync(Roles.Admin);
        var product = await t.AddProductAsync();
        SaleResponse sale = await t.Sales.CreateAsync(Sale(product.Id, 5), user.Id);

        SaleResponse cancelled = await t.Sales.CancelAsync(sale.Id, new CancelSaleRequest("Cliente desistiu"), user.Id);

        Assert.Equal(SaleStatus.Cancelled, cancelled.Status);
        Assert.Equal("Cliente desistiu", cancelled.CancelReason);
        Assert.NotNull(cancelled.CancelledAt);
        Assert.Equal(30, product.StockQuantity);

        StockMovement refund = await t.Db.StockMovements.SingleAsync(m => m.Type == StockMovementType.Entry);
        Assert.Equal(5, refund.Quantity);
        Assert.Equal(sale.Id, refund.SaleId);
    }

    [Fact]
    public async Task Cancel_Twice_Throws()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync(Roles.Admin);
        var product = await t.AddProductAsync();
        SaleResponse sale = await t.Sales.CreateAsync(Sale(product.Id, 5), user.Id);
        await t.Sales.CancelAsync(sale.Id, new CancelSaleRequest("Erro"), user.Id);

        await Assert.ThrowsAsync<BusinessRuleException>(() =>
            t.Sales.CancelAsync(sale.Id, new CancelSaleRequest("De novo"), user.Id));
        Assert.Equal(30, product.StockQuantity); // não devolve duas vezes
    }

    [Fact]
    public async Task List_FiltersByStatusAndPaginates()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync(Roles.Admin);
        var product = await t.AddProductAsync();
        for (int i = 0; i < 5; i++) await t.Sales.CreateAsync(Sale(product.Id, 1), user.Id);
        await t.Sales.CancelAsync(1, new CancelSaleRequest("Teste"), user.Id);

        PagedResult<SaleResponse> page = await t.Sales.ListAsync(
            new SaleFilter(Status: SaleStatus.Completed), new PageRequest(page: 2, pageSize: 3));

        Assert.Equal(4, page.TotalItems);
        Assert.Equal(2, page.TotalPages);
        Assert.Single(page.Items);
    }
}
