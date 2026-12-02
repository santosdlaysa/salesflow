using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SalesFlow.Api.Common;
using SalesFlow.Api.Modules.Sales;

namespace SalesFlow.Api.Modules.Customers;

[ApiController]
[Route("api/customers")]
[Produces("application/json")]
[Authorize(Roles = Roles.AdminOrSeller)]
public class CustomersController(CustomerService customerService, SaleService saleService) : ControllerBase
{
    /// <summary>Lista clientes. Busca por nome, e-mail ou documento.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<CustomerResponse>>> List(
        [FromQuery] string? search, [FromQuery] PageRequest paging)
        => Ok(await customerService.ListAsync(search, paging));

    /// <summary>Dados do cliente com resumo de compras.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<CustomerDetailResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CustomerDetailResponse>> Get(int id)
        => Ok(await customerService.GetAsync(id));

    /// <summary>Histórico de compras do cliente.</summary>
    [HttpGet("{id:int}/sales")]
    public async Task<ActionResult<PagedResult<SaleResponse>>> Sales(int id, [FromQuery] PageRequest paging)
    {
        await customerService.EnsureExistsAsync(id);
        return Ok(await saleService.ListAsync(new SaleFilter(CustomerId: id), paging));
    }

    /// <summary>Cadastra um cliente.</summary>
    [HttpPost]
    [ProducesResponseType<CustomerResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CustomerResponse>> Create(CustomerRequest request)
    {
        CustomerResponse customer = await customerService.CreateAsync(request);
        return CreatedAtAction(nameof(Get), new { id = customer.Id }, customer);
    }

    /// <summary>Atualiza um cliente.</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<CustomerResponse>> Update(int id, CustomerRequest request)
        => Ok(await customerService.UpdateAsync(id, request));

    /// <summary>Exclui (desativa) um cliente (Admin). O histórico de vendas é mantido.</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(int id)
    {
        await customerService.DeleteAsync(id);
        return NoContent();
    }
}
