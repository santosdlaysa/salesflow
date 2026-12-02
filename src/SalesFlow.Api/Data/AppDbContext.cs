using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Modules.Audit;
using SalesFlow.Api.Modules.Auth;
using SalesFlow.Api.Modules.Categories;
using SalesFlow.Api.Modules.Customers;
using SalesFlow.Api.Modules.Products;
using SalesFlow.Api.Modules.Sales;
using SalesFlow.Api.Modules.Stock;

namespace SalesFlow.Api.Data;

/// <summary>
/// Representa o banco de dados (≈ PrismaClient). Cada DbSet é uma tabela.
/// </summary>
public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Sale> Sales => Set<Sale>();
    public DbSet<SaleItem> SaleItems => Set<SaleItem>();
    public DbSet<StockMovement> StockMovements => Set<StockMovement>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    // Equivalente ao schema.prisma: regras de mapeamento das tabelas
    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<User>(e =>
        {
            e.ToTable("users");
            e.Property(u => u.Name).HasMaxLength(100).IsRequired();
            e.Property(u => u.Email).HasMaxLength(200).IsRequired();
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Role).HasMaxLength(20).IsRequired();
        });

        model.Entity<Category>(e =>
        {
            e.ToTable("categories");
            e.Property(c => c.Name).HasMaxLength(80).IsRequired();
            e.Property(c => c.Description).HasMaxLength(300);
        });

        model.Entity<Product>(e =>
        {
            e.ToTable("products", t =>
                // Proteção extra no banco: o estoque nunca pode ficar negativo
                t.HasCheckConstraint("ck_products_stock_non_negative", "\"StockQuantity\" >= 0"));
            e.Property(p => p.Name).HasMaxLength(120).IsRequired();
            e.Property(p => p.Description).HasMaxLength(500);
            e.Property(p => p.CostPrice).HasPrecision(18, 2);
            e.Property(p => p.SalePrice).HasPrecision(18, 2);
            e.Ignore(p => p.UnitProfit);
            e.HasOne(p => p.Category).WithMany(c => c.Products)
                .HasForeignKey(p => p.CategoryId).OnDelete(DeleteBehavior.SetNull);
        });

        model.Entity<Customer>(e =>
        {
            e.ToTable("customers");
            e.Property(c => c.Name).HasMaxLength(120).IsRequired();
            e.Property(c => c.Document).HasMaxLength(14);
            e.HasIndex(c => c.Document).IsUnique();  // vários NULL são permitidos no PostgreSQL
            e.Property(c => c.Email).HasMaxLength(200);
            e.Property(c => c.Phone).HasMaxLength(20);
            e.HasIndex(c => c.Name);
        });

        model.Entity<Sale>(e =>
        {
            e.ToTable("sales");
            e.Property(s => s.TotalAmount).HasPrecision(18, 2);
            e.Property(s => s.TotalCost).HasPrecision(18, 2);
            e.Property(s => s.GrossProfit).HasPrecision(18, 2);
            e.Property(s => s.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(s => s.CancelReason).HasMaxLength(200);
            e.HasIndex(s => s.CreatedAt);
            e.HasOne(s => s.User).WithMany().HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(s => s.Customer).WithMany().HasForeignKey(s => s.CustomerId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<User>().WithMany().HasForeignKey(s => s.CancelledByUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(s => s.Items).WithOne(i => i.Sale).HasForeignKey(i => i.SaleId).OnDelete(DeleteBehavior.Cascade);
        });

        model.Entity<SaleItem>(e =>
        {
            e.ToTable("sale_items");
            e.Property(i => i.UnitPrice).HasPrecision(18, 2);
            e.Property(i => i.UnitCost).HasPrecision(18, 2);
            e.Ignore(i => i.Subtotal);
            e.Ignore(i => i.TotalCost);
            e.HasOne(i => i.Product).WithMany().HasForeignKey(i => i.ProductId).OnDelete(DeleteBehavior.Restrict);
        });

        model.Entity<StockMovement>(e =>
        {
            e.ToTable("stock_movements");
            e.Property(m => m.Type).HasConversion<string>().HasMaxLength(10); // grava "Entry"/"Exit"
            e.Property(m => m.Reason).HasMaxLength(200).IsRequired();
            e.HasIndex(m => m.CreatedAt);
            e.HasOne(m => m.Product).WithMany().HasForeignKey(m => m.ProductId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(m => m.Sale).WithMany().HasForeignKey(m => m.SaleId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(m => m.User).WithMany().HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.SetNull);
        });

        model.Entity<AuditLog>(e =>
        {
            e.ToTable("audit_logs");
            e.Property(a => a.UserName).HasMaxLength(100);
            e.Property(a => a.Action).HasMaxLength(30).IsRequired();
            e.Property(a => a.Entity).HasMaxLength(30).IsRequired();
            e.Property(a => a.Details).HasMaxLength(500);
            e.HasIndex(a => a.CreatedAt);
            e.HasIndex(a => new { a.Entity, a.EntityId });
        });
    }
}
