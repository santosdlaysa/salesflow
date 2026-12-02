using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SalesFlow.Api.Common;

namespace SalesFlow.Api.Modules.Sales;

[ApiController]
[Route("api/sales")]
[Produces("application/json")]
[Authorize(Roles = Roles.AdminOrSeller)]
public class SalesController(SaleService saleService) : ControllerBase
{
    /// <summary>Registra uma venda com um ou mais produtos (cliente opcional).</summary>
    [HttpPost]
    [ProducesResponseType<SaleResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<SaleResponse>> Create(CreateSaleRequest request)
    {
        SaleResponse sale = await saleService.CreateAsync(request, User.GetUserId());
        return CreatedAtAction(nameof(Get), new { id = sale.Id }, sale);
    }

    /// <summary>Lista as vendas. Filtros: período (yyyy-MM-dd), status e cliente.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<SaleResponse>>> List(
        [FromQuery] DateOnly? from, [FromQuery] DateOnly? to,
        [FromQuery] SaleStatus? status, [FromQuery] int? customerId,
        [FromQuery] PageRequest paging)
        => Ok(await saleService.ListAsync(new SaleFilter(from, to, status, customerId), paging));

    /// <summary>Busca uma venda pelo id.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<SaleResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<SaleResponse>> Get(int id)
        => Ok(await saleService.GetAsync(id));

    /// <summary>Cancela uma venda e devolve os itens ao estoque (Admin).</summary>
    [HttpPost("{id:int}/cancel")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType<SaleResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<SaleResponse>> Cancel(int id, CancelSaleRequest request)
        => Ok(await saleService.CancelAsync(id, request, User.GetUserId()));
}
