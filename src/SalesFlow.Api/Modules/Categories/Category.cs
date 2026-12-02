using System.ComponentModel.DataAnnotations;
using SalesFlow.Api.Modules.Products;

namespace SalesFlow.Api.Modules.Categories;

public class Category
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Product> Products { get; set; } = [];
}

public record CategoryRequest(
    [Required, StringLength(80, MinimumLength = 2)] string Name,
    [StringLength(300)] string? Description);

public record CategoryResponse(int Id, string Name, string? Description, int ProductCount);
