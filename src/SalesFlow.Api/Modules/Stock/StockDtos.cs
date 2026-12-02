using System.ComponentModel.DataAnnotations;

namespace SalesFlow.Api.Modules.Stock;

public record ReplenishStockRequest(
    [Range(1, int.MaxValue)] int ProductId,
    [Range(1, 1_000_000)] int Quantity,
    [StringLength(200)] string? Reason);

public record StockMovementResponse(
    int Id,
    int ProductId,
    string ProductName,
    StockMovementType Type,
    int Quantity,
    int StockAfter,
    string Reason,
    int? SaleId,
    int? UserId,
    string? UserName,
    DateTime CreatedAt);

public record StockMovementFilter(
    int? ProductId = null,
    StockMovementType? Type = null,
    DateOnly? From = null,
    DateOnly? To = null);
