using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Data;
using SalesFlow.Api.Modules.Audit;
using SalesFlow.Api.Modules.Products;

namespace SalesFlow.Api.Modules.Stock;

public class StockService(AppDbContext db, AuditService audit, AppTime time)
{
    public async Task<StockMovementResponse> ReplenishAsync(ReplenishStockRequest request, int userId)
    {
        Product product = await db.Products.FirstOrDefaultAsync(p => p.Id == request.ProductId && p.IsActive)
            ?? throw new NotFoundException($"Produto {request.ProductId} não encontrado.");

        string reason = string.IsNullOrWhiteSpace(request.Reason) ? "Reposição" : request.Reason.Trim();
        StockMovement movement = StockMovement.Entry(product, request.Quantity, reason, userId);
        db.StockMovements.Add(movement);

        audit.Log(AuditActions.Replenish, AuditEntities.Stock, product.Id,
            $"+{request.Quantity} un. de '{product.Name}' ({reason}). Saldo: {product.StockQuantity}");

        await db.SaveChangesAsync();
        return await Project(db.StockMovements.Where(m => m.Id == movement.Id)).SingleAsync();
    }

    public async Task<PagedResult<StockMovementResponse>> ListMovementsAsync(
        StockMovementFilter filter, PageRequest paging)
    {
        IQueryable<StockMovement> query = db.StockMovements.AsNoTracking();

        if (filter.ProductId is not null) query = query.Where(m => m.ProductId == filter.ProductId);
        if (filter.Type is not null) query = query.Where(m => m.Type == filter.Type);

        (DateTime? start, DateTime? end) = time.ToUtcRange(filter.From, filter.To);
        if (start is not null) query = query.Where(m => m.CreatedAt >= start);
        if (end is not null) query = query.Where(m => m.CreatedAt < end);

        return await Project(query.OrderByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id))
            .ToPagedAsync(paging);
    }

    private static IQueryable<StockMovementResponse> Project(IQueryable<StockMovement> query)
        => query.Select(m => new StockMovementResponse(
            m.Id, m.ProductId, m.Product.Name, m.Type, m.Quantity, m.StockAfter, m.Reason,
            m.SaleId, m.UserId, m.User != null ? m.User.Name : null, m.CreatedAt));
}
