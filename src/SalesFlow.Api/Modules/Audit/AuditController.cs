using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SalesFlow.Api.Common;

namespace SalesFlow.Api.Modules.Audit;

[ApiController]
[Route("api/audit")]
[Produces("application/json")]
[Authorize(Roles = Roles.Admin)]
public class AuditController(AuditService auditService) : ControllerBase
{
    /// <summary>Histórico de ações no sistema. Filtros: entidade, usuário e período.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<AuditLogResponse>>> List(
        [FromQuery] string? entity, [FromQuery] int? userId,
        [FromQuery] DateOnly? from, [FromQuery] DateOnly? to,
        [FromQuery] PageRequest paging)
        => Ok(await auditService.ListAsync(entity, userId, from, to, paging));
}
