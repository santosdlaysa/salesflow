using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SalesFlow.Api.Common;

namespace SalesFlow.Api.Modules.Categories;

[ApiController]
[Route("api/categories")]
[Produces("application/json")]
[Authorize(Roles = Roles.AdminOrSeller)]
public class CategoriesController(CategoryService categoryService) : ControllerBase
{
    /// <summary>Lista as categorias ativas com a quantidade de produtos.</summary>
    [HttpGet]
    public async Task<ActionResult<List<CategoryResponse>>> List()
        => Ok(await categoryService.ListAsync());

    /// <summary>Busca uma categoria.</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<CategoryResponse>> Get(int id)
        => Ok(await categoryService.GetAsync(id));

    /// <summary>Cria uma categoria (Admin).</summary>
    [HttpPost]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType<CategoryResponse>(StatusCodes.Status201Created)]
    public async Task<ActionResult<CategoryResponse>> Create(CategoryRequest request)
    {
        CategoryResponse category = await categoryService.CreateAsync(request);
        return CreatedAtAction(nameof(Get), new { id = category.Id }, category);
    }

    /// <summary>Atualiza uma categoria (Admin).</summary>
    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<ActionResult<CategoryResponse>> Update(int id, CategoryRequest request)
        => Ok(await categoryService.UpdateAsync(id, request));

    /// <summary>Exclui uma categoria sem produtos ativos (Admin).</summary>
    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(int id)
    {
        await categoryService.DeleteAsync(id);
        return NoContent();
    }
}
