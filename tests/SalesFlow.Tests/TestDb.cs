using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Options;
using SalesFlow.Api.Common;
using SalesFlow.Api.Data;
using SalesFlow.Api.Modules.Audit;
using SalesFlow.Api.Modules.Auth;
using SalesFlow.Api.Modules.Categories;
using SalesFlow.Api.Modules.Customers;
using SalesFlow.Api.Modules.Products;
using SalesFlow.Api.Modules.Reports;
using SalesFlow.Api.Modules.Sales;
using SalesFlow.Api.Modules.Stock;

namespace SalesFlow.Tests;

/// <summary>Usuário "logado" falso para os testes.</summary>
public class FakeCurrentUser : ICurrentUser
{
    public int? Id { get; set; } = 1;
    public string? Name { get; set; } = "Teste";
}

/// <summary>
/// Banco em memória novo para cada teste (isolado, sem PostgreSQL) e
/// atalhos para criar os services como a injeção de dependências faria.
/// </summary>
public sealed class TestDb : IAsyncDisposable
{
    public AppDbContext Db { get; }
    public FakeCurrentUser CurrentUser { get; } = new();
    public AppTime Time { get; }

    public TestDb(string timeZone = "UTC")
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;
        Db = new AppDbContext(options);
        Time = new AppTime(Options.Create(new AppOptions { TimeZone = timeZone }));
    }

    public AuditService Audit => new(Db, CurrentUser, Time);
    public ProductService Products => new(Db, Audit, CurrentUser);
    public CategoryService Categories => new(Db, Audit);
    public CustomerService Customers => new(Db, Audit);
    public SaleService Sales => new(Db, Audit, Time);
    public StockService Stock => new(Db, Audit, Time);
    public ReportService Reports => new(Db, Time);

    public async Task<User> AddUserAsync(string role = Roles.Seller)
    {
        var user = new User { Name = "Vendedor Teste", Email = $"{Guid.NewGuid()}@teste.com", Role = role };
        Db.Users.Add(user);
        await Db.SaveChangesAsync();
        CurrentUser.Id = user.Id;
        CurrentUser.Name = user.Name;
        return user;
    }

    /// <summary>A capinha do Desafio 01: custo 8, venda 20, estoque 30.</summary>
    public async Task<Product> AddProductAsync(
        string name = "Capinha de silicone", decimal cost = 8m, decimal price = 20m, int stock = 30)
    {
        var product = new Product { Name = name, CostPrice = cost, SalePrice = price, StockQuantity = stock };
        Db.Products.Add(product);
        await Db.SaveChangesAsync();
        return product;
    }

    public ValueTask DisposeAsync() => Db.DisposeAsync();
}
