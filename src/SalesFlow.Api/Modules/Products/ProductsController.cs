using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SalesFlow.Api.Common;

namespace SalesFlow.Api.Modules.Products;

[ApiController]
[Route("api/products")]
[Produces("application/json")]
[Authorize(Roles = Roles.AdminOrSeller)]
public class ProductsController(ProductService productService) : ControllerBase
{
    /// <summary>Lista os produtos ativos. Filtros: nome e categoria.</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResult<ProductResponse>>> List(
        [FromQuery] string? search, [FromQuery] int? categoryId, [FromQuery] PageRequest paging)
        => Ok(await productService.ListAsync(search, categoryId, paging));

    /// <summary>Busca um produto pelo id.</summary>
    [HttpGet("{id:int}")]
    [ProducesResponseType<ProductResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProductResponse>> Get(int id)
        => Ok(await productService.GetAsync(id));

    /// <summary>Cadastra um produto (somente administrador).</summary>
    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType<ProductResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ProductResponse>> Create(CreateProductRequest request)
    {
        ProductResponse product = await productService.CreateAsync(request);
        return CreatedAtAction(nameof(Get), new { id = product.Id }, product);
    }

    /// <summary>Atualiza dados e preços. O estoque muda apenas por vendas e reposições.</summary>
    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType<ProductResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ProductResponse>> Update(int id, UpdateProductRequest request)
        => Ok(await productService.UpdateAsync(id, request));

    /// <summary>Exclui (desativa) um produto. O histórico de vendas é preservado.</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(int id)
    {
        await productService.DeleteAsync(id);
        return NoContent();
    }
}
