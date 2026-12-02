using SalesFlow.Api.Common;
using SalesFlow.Api.Modules.Categories;
using SalesFlow.Api.Modules.Customers;
using SalesFlow.Api.Modules.Sales;

namespace SalesFlow.Tests;

public class CategoryAndCustomerTests
{
    [Fact]
    public async Task Category_DuplicateName_IgnoringCase_Throws()
    {
        await using var t = new TestDb();
        await t.Categories.CreateAsync(new CategoryRequest("Capinhas", null));

        await Assert.ThrowsAsync<ConflictException>(() => t.Categories.CreateAsync(new CategoryRequest("capinhas", null)));
    }

    [Fact]
    public async Task Category_DeleteWithActiveProducts_ThrowsConflict()
    {
        await using var t = new TestDb();
        CategoryResponse category = await t.Categories.CreateAsync(new CategoryRequest("Capinhas", null));
        var product = await t.AddProductAsync();
        product.CategoryId = category.Id;
        await t.Db.SaveChangesAsync();

        Assert.Equal(1, (await t.Categories.GetAsync(category.Id)).ProductCount);
        await Assert.ThrowsAsync<ConflictException>(() => t.Categories.DeleteAsync(category.Id));

        // Sem produtos ativos, pode excluir
        await t.Products.DeleteAsync(product.Id);
        await t.Categories.DeleteAsync(category.Id);
        Assert.Empty(await t.Categories.ListAsync());
    }

    [Theory]
    [InlineData("529.982.247-25", "52998224725")]
    [InlineData("11.222.333/0001-81", "11222333000181")]
    [InlineData("", null)]
    [InlineData(null, null)]
    public void Customer_NormalizesDocument(string? input, string? expected)
        => Assert.Equal(expected, CustomerService.NormalizeDocument(input));

    [Fact]
    public void Customer_InvalidDocumentLength_Throws()
        => Assert.Throws<BusinessRuleException>(() => CustomerService.NormalizeDocument("123"));

    [Fact]
    public async Task Customer_DuplicateDocument_ThrowsConflict()
    {
        await using var t = new TestDb();
        await t.Customers.CreateAsync(new CustomerRequest("Maria", "529.982.247-25", null, null));

        await Assert.ThrowsAsync<ConflictException>(() =>
            t.Customers.CreateAsync(new CustomerRequest("Outra", "52998224725", null, null)));
    }

    [Fact]
    public async Task Customer_Search_ByNameOrDocument()
    {
        await using var t = new TestDb();
        await t.Customers.CreateAsync(new CustomerRequest("Maria Oliveira", "52998224725", "Maria@Ex.com", null));
        await t.Customers.CreateAsync(new CustomerRequest("João Pereira", null, null, "(95) 99876-5432"));

        Assert.Equal("Maria Oliveira", Assert.Single((await t.Customers.ListAsync("maria", new PageRequest())).Items).Name);
        Assert.Equal("Maria Oliveira", Assert.Single((await t.Customers.ListAsync("529.982", new PageRequest())).Items).Name);
        Assert.Equal(2, (await t.Customers.ListAsync(null, new PageRequest())).TotalItems);
    }

    [Fact]
    public async Task Customer_Detail_SummarizesCompletedPurchasesOnly()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync(Roles.Admin);
        var product = await t.AddProductAsync();
        CustomerResponse customer = await t.Customers.CreateAsync(new CustomerRequest("Maria", null, null, null));

        await t.Sales.CreateAsync(new CreateSaleRequest([new SaleItemRequest(product.Id, 2)], customer.Id), user.Id);
        SaleResponse second = await t.Sales.CreateAsync(
            new CreateSaleRequest([new SaleItemRequest(product.Id, 3)], customer.Id), user.Id);
        await t.Sales.CreateAsync(new CreateSaleRequest([new SaleItemRequest(product.Id, 1)], customer.Id), user.Id);
        await t.Sales.CancelAsync(second.Id, new CancelSaleRequest("Teste"), user.Id);

        CustomerDetailResponse detail = await t.Customers.GetAsync(customer.Id);

        Assert.Equal(2, detail.PurchaseCount);
        Assert.Equal(60m, detail.TotalSpent);  // 2×20 + 1×20 (a cancelada não conta)
        Assert.NotNull(detail.LastPurchaseAt);

        // O histórico mostra todas, inclusive a cancelada
        var history = await t.Sales.ListAsync(new SaleFilter(CustomerId: customer.Id), new PageRequest());
        Assert.Equal(3, history.TotalItems);
    }
}
