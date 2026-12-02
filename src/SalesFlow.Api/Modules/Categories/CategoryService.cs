using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Data;
using SalesFlow.Api.Modules.Audit;

namespace SalesFlow.Api.Modules.Categories;

public class CategoryService(AppDbContext db, AuditService audit)
{
    public async Task<List<CategoryResponse>> ListAsync()
        // Ordena ANTES de projetar: o EF não traduz OrderBy sobre o record do construtor.
        => await Project(db.Categories.AsNoTracking().Where(c => c.IsActive).OrderBy(c => c.Name))
            .ToListAsync();

    public async Task<CategoryResponse> GetAsync(int id)
        => await Project(db.Categories.AsNoTracking().Where(c => c.Id == id && c.IsActive))
               .FirstOrDefaultAsync()
           ?? throw new NotFoundException($"Categoria {id} não encontrada.");

    public async Task<CategoryResponse> CreateAsync(CategoryRequest request)
    {
        string name = request.Name.Trim();
        await EnsureUniqueNameAsync(name, ignoreId: null);

        var category = new Category { Name = name, Description = request.Description?.Trim() };
        db.Categories.Add(category);
        await audit.SaveWithLogAsync(() => category.Id, AuditActions.Create, AuditEntities.Category,
            $"Categoria '{category.Name}' criada");

        return new CategoryResponse(category.Id, category.Name, category.Description, 0);
    }

    public async Task<CategoryResponse> UpdateAsync(int id, CategoryRequest request)
    {
        Category category = await FindActiveAsync(id);
        string name = request.Name.Trim();
        await EnsureUniqueNameAsync(name, ignoreId: id);

        string oldName = category.Name;
        category.Name = name;
        category.Description = request.Description?.Trim();

        audit.Log(AuditActions.Update, AuditEntities.Category, id,
            oldName == name ? $"Categoria '{name}' atualizada" : $"Categoria renomeada de '{oldName}' para '{name}'");
        await db.SaveChangesAsync();
        return await GetAsync(id);
    }

    public async Task DeleteAsync(int id)
    {
        Category category = await FindActiveAsync(id);

        int products = await db.Products.CountAsync(p => p.CategoryId == id && p.IsActive);
        if (products > 0)
        {
            throw new ConflictException(
                $"A categoria possui {products} produto(s) ativo(s). Mova-os para outra categoria antes de excluir.");
        }

        category.IsActive = false;
        audit.Log(AuditActions.Delete, AuditEntities.Category, id, $"Categoria '{category.Name}' excluída");
        await db.SaveChangesAsync();
    }

    private static IQueryable<CategoryResponse> Project(IQueryable<Category> query)
        => query.Select(c => new CategoryResponse(
            c.Id, c.Name, c.Description, c.Products.Count(p => p.IsActive)));

    private async Task<Category> FindActiveAsync(int id)
        => await db.Categories.FirstOrDefaultAsync(c => c.Id == id && c.IsActive)
           ?? throw new NotFoundException($"Categoria {id} não encontrada.");

    private async Task EnsureUniqueNameAsync(string name, int? ignoreId)
    {
        string lower = name.ToLower();
        bool exists = await db.Categories.AnyAsync(c =>
            c.IsActive && c.Name.ToLower() == lower && c.Id != ignoreId);
        if (exists)
        {
            throw new ConflictException($"Já existe uma categoria chamada '{name}'.");
        }
    }
}
