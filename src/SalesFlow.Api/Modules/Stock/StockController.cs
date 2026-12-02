using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SalesFlow.Api.Common;

namespace SalesFlow.Api.Modules.Stock;

[ApiController]
[Route("api/stock")]
[Produces("application/json")]
[Authorize(Roles = Roles.Admin)]
public class StockController(StockService stockService) : ControllerBase
{
    /// <summary>Adiciona unidades ao estoque de um produto.</summary>
    [HttpPost("replenish")]
    [ProducesResponseType<StockMovementResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<StockMovementResponse>> Replenish(ReplenishStockRequest request)
        => Ok(await stockService.ReplenishAsync(request, User.GetUserId()));

    /// <summary>Histórico de movimentações. Filtros: produto, tipo (Entry/Exit) e período (yyyy-MM-dd).</summary>
    [HttpGet("movements")]
    public async Task<ActionResult<PagedResult<StockMovementResponse>>> Movements(
        [FromQuery] int? productId, [FromQuery] StockMovementType? type,
        [FromQuery] DateOnly? from, [FromQuery] DateOnly? to,
        [FromQuery] PageRequest paging)
        => Ok(await stockService.ListMovementsAsync(new StockMovementFilter(productId, type, from, to), paging));
}
