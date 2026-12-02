using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Data;
using SalesFlow.Api.Modules.Audit;
using SalesFlow.Api.Modules.Stock;

namespace SalesFlow.Api.Modules.Products;

public class ProductService(AppDbContext db, AuditService audit, ICurrentUser currentUser)
{
    public async Task<PagedResult<ProductResponse>> ListAsync(string? search, int? categoryId, PageRequest paging)
    {
        // IQueryable: a consulta só vai ao banco no final (como o Prisma).
        IQueryable<Product> query = db.Products.AsNoTracking().Where(p => p.IsActive);

        if (!string.IsNullOrWhiteSpace(search))
        {
            string term = search.Trim().ToLower();
            query = query.Where(p => p.Name.ToLower().Contains(term));
        }

        if (categoryId is not null)
        {
            query = query.Where(p => p.CategoryId == categoryId);
        }

        return await Project(query.OrderBy(p => p.Name)).ToPagedAsync(paging);
    }

    public async Task<ProductResponse> GetAsync(int id)
        => await Project(db.Products.AsNoTracking().Where(p => p.Id == id && p.IsActive)).FirstOrDefaultAsync()
           ?? throw new NotFoundException($"Produto {id} não encontrado.");

    public async Task<ProductResponse> CreateAsync(CreateProductRequest request)
    {
        await EnsureCategoryAsync(request.CategoryId);

        var product = new Product
        {
            Name = request.Name.Trim(),
            Description = request.Description?.Trim(),
            CategoryId = request.CategoryId,
            CostPrice = request.CostPrice,
            SalePrice = request.SalePrice
        };
        db.Products.Add(product);

        // O estoque começa em 0 e o StockMovement.Entry soma a quantidade inicial,
        // assim ela também fica registrada no histórico (auditoria).
        if (request.InitialStock > 0)
        {
            db.StockMovements.Add(StockMovement.Entry(product, request.InitialStock, "Estoque inicial", currentUser.Id));
        }

        await audit.SaveWithLogAsync(() => product.Id, AuditActions.Create, AuditEntities.Product,
            $"Produto '{product.Name}' cadastrado (preço {Format.Money(product.SalePrice)}, estoque {product.StockQuantity})");
        return await GetAsync(product.Id);
    }

    public async Task<ProductResponse> UpdateAsync(int id, UpdateProductRequest request)
    {
        Product product = await FindActiveAsync(id);
        await EnsureCategoryAsync(request.CategoryId);

        string changes = DescribePriceChange(product, request);

        product.Name = request.Name.Trim();
        product.Description = request.Description?.Trim();
        product.CategoryId = request.CategoryId;
        product.CostPrice = request.CostPrice;
        product.SalePrice = request.SalePrice;
        product.UpdatedAt = DateTime.UtcNow;

        audit.Log(AuditActions.Update, AuditEntities.Product, id, $"Produto '{product.Name}' atualizado{changes}");

        // O EF detecta as alterações sozinho (change tracking) e gera o UPDATE.
        await db.SaveChangesAsync();
        return await GetAsync(id);
    }

    public async Task DeleteAsync(int id)
    {
        Product product = await FindActiveAsync(id);
        product.IsActive = false;
        product.UpdatedAt = DateTime.UtcNow;

        audit.Log(AuditActions.Delete, AuditEntities.Product, id, $"Produto '{product.Name}' excluído");
        await db.SaveChangesAsync();
    }

    private static IQueryable<ProductResponse> Project(IQueryable<Product> query)
        => query.Select(p => new ProductResponse(
            p.Id, p.Name, p.Description, p.CategoryId,
            p.Category != null ? p.Category.Name : null,
            p.CostPrice, p.SalePrice, p.SalePrice - p.CostPrice,
            p.StockQuantity, p.CreatedAt, p.UpdatedAt));

    private static string DescribePriceChange(Product p, UpdateProductRequest r)
    {
        var parts = new List<string>();
        if (p.SalePrice != r.SalePrice) parts.Add($"preço {Format.Money(p.SalePrice)} → {Format.Money(r.SalePrice)}");
        if (p.CostPrice != r.CostPrice) parts.Add($"custo {Format.Money(p.CostPrice)} → {Format.Money(r.CostPrice)}");
        return parts.Count == 0 ? "" : $" ({string.Join(", ", parts)})";
    }

    private async Task EnsureCategoryAsync(int? categoryId)
    {
        if (categoryId is not null && !await db.Categories.AnyAsync(c => c.Id == categoryId && c.IsActive))
        {
            throw new NotFoundException($"Categoria {categoryId} não encontrada.");
        }
    }

    private async Task<Product> FindActiveAsync(int id)
        => await db.Products.FirstOrDefaultAsync(p => p.Id == id && p.IsActive)
           ?? throw new NotFoundException($"Produto {id} não encontrado.");
}
