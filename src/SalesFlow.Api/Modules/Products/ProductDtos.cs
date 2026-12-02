using System.ComponentModel.DataAnnotations;

namespace SalesFlow.Api.Modules.Products;

public record CreateProductRequest(
    [Required, StringLength(120, MinimumLength = 2)] string Name,
    [StringLength(500)] string? Description,
    [Range(0, 1_000_000)] decimal CostPrice,
    [Range(0.01, 1_000_000)] decimal SalePrice,
    [Range(0, 1_000_000)] int InitialStock = 0,
    int? CategoryId = null);

public record UpdateProductRequest(
    [Required, StringLength(120, MinimumLength = 2)] string Name,
    [StringLength(500)] string? Description,
    [Range(0, 1_000_000)] decimal CostPrice,
    [Range(0.01, 1_000_000)] decimal SalePrice,
    int? CategoryId = null);

public record ProductResponse(
    int Id,
    string Name,
    string? Description,
    int? CategoryId,
    string? CategoryName,
    decimal CostPrice,
    decimal SalePrice,
    decimal UnitProfit,
    int StockQuantity,
    DateTime CreatedAt,
    DateTime? UpdatedAt);
