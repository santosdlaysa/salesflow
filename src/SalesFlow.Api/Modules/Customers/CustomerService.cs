using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Data;
using SalesFlow.Api.Modules.Audit;
using SalesFlow.Api.Modules.Sales;

namespace SalesFlow.Api.Modules.Customers;

public class CustomerService(AppDbContext db, AuditService audit)
{
    public async Task<PagedResult<CustomerResponse>> ListAsync(string? search, PageRequest paging)
    {
        IQueryable<Customer> query = db.Customers.AsNoTracking().Where(c => c.IsActive);

        if (!string.IsNullOrWhiteSpace(search))
        {
            string term = search.Trim().ToLower();
            string digits = OnlyDigits(search);
            query = query.Where(c =>
                c.Name.ToLower().Contains(term) ||
                (c.Email != null && c.Email.Contains(term)) ||
                (digits != "" && c.Document != null && c.Document.Contains(digits)));
        }

        PagedResult<Customer> page = await query.OrderBy(c => c.Name).ToPagedAsync(paging);
        return page.Map(CustomerResponse.From);
    }

    public async Task<CustomerDetailResponse> GetAsync(int id)
    {
        Customer c = await FindActiveAsync(id);

        // Resumo das compras concluídas desse cliente
        var stats = await db.Sales
            .Where(s => s.CustomerId == id && s.Status == SaleStatus.Completed)
            .GroupBy(s => s.CustomerId)
            .Select(g => new
            {
                Count = g.Count(),
                Total = g.Sum(s => s.TotalAmount),
                Last = g.Max(s => s.CreatedAt)
            })
            .FirstOrDefaultAsync();

        return new CustomerDetailResponse(
            c.Id, c.Name, c.Document, c.Email, c.Phone, c.CreatedAt, c.UpdatedAt,
            stats?.Count ?? 0, stats?.Total ?? 0, stats?.Last);
    }

    public async Task<CustomerResponse> CreateAsync(CustomerRequest request)
    {
        var customer = new Customer();
        await ApplyAsync(customer, request);

        db.Customers.Add(customer);
        await audit.SaveWithLogAsync(() => customer.Id, AuditActions.Create, AuditEntities.Customer,
            $"Cliente '{customer.Name}' cadastrado");
        return CustomerResponse.From(customer);
    }

    public async Task<CustomerResponse> UpdateAsync(int id, CustomerRequest request)
    {
        Customer customer = await FindActiveAsync(id);
        await ApplyAsync(customer, request);
        customer.UpdatedAt = DateTime.UtcNow;

        audit.Log(AuditActions.Update, AuditEntities.Customer, id, $"Cliente '{customer.Name}' atualizado");
        await db.SaveChangesAsync();
        return CustomerResponse.From(customer);
    }

    public async Task DeleteAsync(int id)
    {
        Customer customer = await FindActiveAsync(id);
        customer.IsActive = false;
        customer.UpdatedAt = DateTime.UtcNow;

        audit.Log(AuditActions.Delete, AuditEntities.Customer, id, $"Cliente '{customer.Name}' excluído");
        await db.SaveChangesAsync();
    }

    public async Task EnsureExistsAsync(int id) => await FindActiveAsync(id);

    private async Task ApplyAsync(Customer customer, CustomerRequest request)
    {
        string? document = NormalizeDocument(request.Document);

        if (document is not null &&
            await db.Customers.AnyAsync(c => c.Document == document && c.Id != customer.Id))
        {
            throw new ConflictException("Já existe um cliente com este CPF/CNPJ.");
        }

        customer.Name = request.Name.Trim();
        customer.Document = document;
        customer.Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant();
        customer.Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : OnlyDigits(request.Phone);
    }

    /// <summary>Remove pontos e traços: "123.456.789-09" → "12345678909".</summary>
    public static string? NormalizeDocument(string? document)
    {
        if (string.IsNullOrWhiteSpace(document)) return null;

        string digits = OnlyDigits(document);
        if (digits.Length is not (11 or 14))
        {
            throw new BusinessRuleException("O documento deve ser um CPF (11 dígitos) ou CNPJ (14 dígitos).");
        }
        return digits;
    }

    private static string OnlyDigits(string value) => new(value.Where(char.IsDigit).ToArray());

    private async Task<Customer> FindActiveAsync(int id)
        => await db.Customers.FirstOrDefaultAsync(c => c.Id == id && c.IsActive)
           ?? throw new NotFoundException($"Cliente {id} não encontrado.");
}
