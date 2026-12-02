using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Data;
using SalesFlow.Api.Modules.Audit;
using SalesFlow.Api.Modules.Auth;
using SalesFlow.Api.Modules.Customers;
using SalesFlow.Api.Modules.Products;
using SalesFlow.Api.Modules.Stock;

namespace SalesFlow.Api.Modules.Sales;

public class SaleService(AppDbContext db, AuditService audit, AppTime time)
{
    public async Task<SaleResponse> CreateAsync(CreateSaleRequest request, int userId)
    {
        if (request.Items is null || request.Items.Count == 0)
        {
            throw new BusinessRuleException("A venda precisa ter pelo menos um item.");
        }

        // Se o mesmo produto vier repetido, somamos as quantidades (LINQ GroupBy ≈ reduce no JS).
        var requested = request.Items
            .GroupBy(i => i.ProductId)
            .Select(g => new { ProductId = g.Key, Quantity = g.Sum(i => i.Quantity) })
            .ToList();

        List<int> ids = requested.Select(r => r.ProductId).ToList();
        Dictionary<int, Product> products = await db.Products
            .Where(p => ids.Contains(p.Id) && p.IsActive)
            .ToDictionaryAsync(p => p.Id);

        User seller = await db.Users.FindAsync(userId)
            ?? throw new UnauthorizedException("Usuário não encontrado.");

        Customer? customer = null;
        if (request.CustomerId is not null)
        {
            customer = await db.Customers.FirstOrDefaultAsync(c => c.Id == request.CustomerId && c.IsActive)
                ?? throw new NotFoundException($"Cliente {request.CustomerId} não encontrado.");
        }

        var sale = new Sale { User = seller, Customer = customer };

        foreach (var item in requested)
        {
            if (!products.TryGetValue(item.ProductId, out Product? product))
            {
                throw new NotFoundException($"Produto {item.ProductId} não encontrado.");
            }

            if (!product.CanSell(item.Quantity))
            {
                throw new BusinessRuleException(
                    $"Estoque insuficiente para '{product.Name}'. " +
                    $"Solicitado: {item.Quantity}, disponível: {product.StockQuantity}.");
            }

            sale.AddItem(product, item.Quantity);
            db.StockMovements.Add(StockMovement.Exit(product, item.Quantity, sale, userId));
        }

        db.Sales.Add(sale);

        // Venda, itens, estoque, movimentações e auditoria são gravados juntos
        // (transação): ou grava tudo, ou nada.
        await audit.SaveWithLogAsync(() => sale.Id, AuditActions.Create, AuditEntities.Sale,
            $"Venda de {Format.Money(sale.TotalAmount)} ({sale.Items.Sum(i => i.Quantity)} itens)" +
            (customer is null ? "" : $" para '{customer.Name}'"));

        return ToResponse(sale);
    }

    public async Task<SaleResponse> CancelAsync(int id, CancelSaleRequest request, int userId)
    {
        Sale sale = await db.Sales
            .Include(s => s.User)
            .Include(s => s.Customer)
            .Include(s => s.Items).ThenInclude(i => i.Product)
            .FirstOrDefaultAsync(s => s.Id == id)
            ?? throw new NotFoundException($"Venda {id} não encontrada.");

        sale.Cancel(request.Reason.Trim(), userId);

        // Estorno: devolve ao estoque tudo que saiu na venda
        foreach (SaleItem item in sale.Items)
        {
            db.StockMovements.Add(StockMovement.Entry(
                item.Product, item.Quantity, $"Estorno da venda #{sale.Id}", userId, sale));
        }

        audit.Log(AuditActions.Cancel, AuditEntities.Sale, sale.Id,
            $"Venda de {Format.Money(sale.TotalAmount)} cancelada. Motivo: {sale.CancelReason}");

        await db.SaveChangesAsync();
        return ToResponse(sale);
    }

    public async Task<PagedResult<SaleResponse>> ListAsync(SaleFilter filter, PageRequest paging)
    {
        (DateTime? start, DateTime? end) = time.ToUtcRange(filter.From, filter.To);

        IQueryable<Sale> query = QueryWithDetails();
        if (start is not null) query = query.Where(s => s.CreatedAt >= start);
        if (end is not null) query = query.Where(s => s.CreatedAt < end);
        if (filter.Status is not null) query = query.Where(s => s.Status == filter.Status);
        if (filter.CustomerId is not null) query = query.Where(s => s.CustomerId == filter.CustomerId);

        PagedResult<Sale> page = await query
            .OrderByDescending(s => s.CreatedAt).ThenByDescending(s => s.Id)
            .ToPagedAsync(paging);
        return page.Map(ToResponse);
    }

    public async Task<SaleResponse> GetAsync(int id)
    {
        Sale sale = await QueryWithDetails().FirstOrDefaultAsync(s => s.Id == id)
            ?? throw new NotFoundException($"Venda {id} não encontrada.");
        return ToResponse(sale);
    }

    // Include = carrega as tabelas relacionadas (como o "include" do Prisma)
    private IQueryable<Sale> QueryWithDetails() => db.Sales
        .AsNoTracking()
        .AsSplitQuery()
        .Include(s => s.User)
        .Include(s => s.Customer)
        .Include(s => s.Items).ThenInclude(i => i.Product);

    private static SaleResponse ToResponse(Sale s) => new(
        s.Id,
        s.CreatedAt,
        s.Status,
        s.User.Id,
        s.User.Name,
        s.Customer?.Id,
        s.Customer?.Name,
        s.TotalAmount,
        s.TotalCost,
        s.GrossProfit,
        s.CancelledAt,
        s.CancelReason,
        s.Items.Select(i => new SaleItemResponse(
            i.Product.Id, i.Product.Name, i.Quantity, i.UnitPrice, i.UnitCost,
            i.Subtotal, i.Subtotal - i.TotalCost)).ToList());
}
