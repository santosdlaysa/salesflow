using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Data;

namespace SalesFlow.Api.Modules.Audit;

public record AuditLogResponse(
    int Id, DateTime CreatedAt, int? UserId, string? UserName,
    string Action, string Entity, int? EntityId, string? Details);

public class AuditService(AppDbContext db, ICurrentUser currentUser, AppTime time)
{
    /// <summary>
    /// Adiciona o registro ao contexto SEM salvar: ele é gravado no mesmo SaveChanges
    /// da operação auditada (mesma transação — ou grava os dois, ou nenhum).
    /// </summary>
    public void Log(string action, string entity, int? entityId, string? details,
                    int? userId = null, string? userName = null)
    {
        db.AuditLogs.Add(new AuditLog
        {
            Action = action,
            Entity = entity,
            EntityId = entityId,
            Details = details,
            UserId = userId ?? currentUser.Id,
            UserName = userName ?? currentUser.Name
        });
    }

    /// <summary>
    /// Para entidades novas o Id só existe depois do INSERT; esta versão
    /// salva a entidade primeiro e depois o log, na mesma transação.
    /// </summary>
    public async Task SaveWithLogAsync(Func<int> getEntityId, string action, string entity, string? details)
    {
        await using var transaction = db.Database.IsRelational()
            ? await db.Database.BeginTransactionAsync()
            : null;

        await db.SaveChangesAsync();
        Log(action, entity, getEntityId(), details);
        await db.SaveChangesAsync();

        if (transaction is not null) await transaction.CommitAsync();
    }

    public async Task<PagedResult<AuditLogResponse>> ListAsync(
        string? entity, int? userId, DateOnly? from, DateOnly? to, PageRequest paging)
    {
        (DateTime? start, DateTime? end) = time.ToUtcRange(from, to);

        IQueryable<AuditLog> query = db.AuditLogs.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(entity)) query = query.Where(a => a.Entity == entity);
        if (userId is not null) query = query.Where(a => a.UserId == userId);
        if (start is not null) query = query.Where(a => a.CreatedAt >= start);
        if (end is not null) query = query.Where(a => a.CreatedAt < end);

        return await query
            .OrderByDescending(a => a.CreatedAt).ThenByDescending(a => a.Id)
            .Select(a => new AuditLogResponse(
                a.Id, a.CreatedAt, a.UserId, a.UserName, a.Action, a.Entity, a.EntityId, a.Details))
            .ToPagedAsync(paging);
    }
}
