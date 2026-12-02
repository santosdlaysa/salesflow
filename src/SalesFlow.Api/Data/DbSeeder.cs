using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Modules.Auth;
using SalesFlow.Api.Modules.Categories;
using SalesFlow.Api.Modules.Customers;
using SalesFlow.Api.Modules.Products;
using SalesFlow.Api.Modules.Stock;

namespace SalesFlow.Api.Data;

/// <summary>Dados iniciais para desenvolvimento. Cada parte só roda se a tabela estiver vazia.</summary>
public static class DbSeeder
{
    public const string AdminEmail = "admin@salesflow.local";
    public const string AdminPassword = "Admin@123";
    public const string SellerEmail = "vendedor@salesflow.local";
    public const string SellerPassword = "Vendedor@123";

    public static async Task SeedAsync(AppDbContext db, IPasswordHasher<User> hasher)
    {
        await SeedUsersAndProductsAsync(db, hasher);
        await SeedCategoriesAsync(db);
        await SeedCustomersAsync(db);
    }

    private static async Task SeedUsersAndProductsAsync(AppDbContext db, IPasswordHasher<User> hasher)
    {
        if (await db.Users.AnyAsync()) return;

        var admin = new User { Name = "Administrador", Email = AdminEmail, Role = Roles.Admin };
        admin.PasswordHash = hasher.HashPassword(admin, AdminPassword);

        var seller = new User { Name = "Vendedor", Email = SellerEmail, Role = Roles.Seller };
        seller.PasswordHash = hasher.HashPassword(seller, SellerPassword);

        db.Users.AddRange(admin, seller);

        // Produtos de exemplo (a capinha do Desafio 01 entre eles)
        (string Name, decimal Cost, decimal Price, int Stock)[] products =
        [
            ("Capinha de silicone", 8.00m, 20.00m, 30),
            ("Película de vidro", 3.50m, 15.00m, 50),
            ("Carregador USB-C 20W", 25.00m, 59.90m, 15),
            ("Fone de ouvido Bluetooth", 45.00m, 99.90m, 10)
        ];

        foreach (var p in products)
        {
            var product = new Product { Name = p.Name, CostPrice = p.Cost, SalePrice = p.Price };
            db.Products.Add(product);
            db.StockMovements.Add(StockMovement.Entry(product, p.Stock, "Estoque inicial", null));
        }

        await db.SaveChangesAsync();
    }

    private static async Task SeedCategoriesAsync(AppDbContext db)
    {
        if (await db.Categories.AnyAsync()) return;

        // Categoria → palavra que identifica os produtos dela
        (string Name, string Keyword)[] categories =
        [
            ("Capinhas", "capinha"),
            ("Películas", "película"),
            ("Carregadores", "carregador"),
            ("Áudio", "fone")
        ];

        List<Product> products = await db.Products.Where(p => p.CategoryId == null).ToListAsync();
        foreach (var (name, keyword) in categories)
        {
            var category = new Category { Name = name };
            db.Categories.Add(category);
            foreach (Product p in products.Where(p => p.Name.Contains(keyword, StringComparison.OrdinalIgnoreCase)))
            {
                p.Category = category;
            }
        }

        await db.SaveChangesAsync();
    }

    private static async Task SeedCustomersAsync(AppDbContext db)
    {
        if (await db.Customers.AnyAsync()) return;

        db.Customers.AddRange(
            new Customer { Name = "Maria Oliveira", Document = "52998224725", Phone = "95991234567", Email = "maria@exemplo.com" },
            new Customer { Name = "João Pereira", Phone = "95998765432" });

        await db.SaveChangesAsync();
    }
}
