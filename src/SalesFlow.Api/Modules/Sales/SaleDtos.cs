using System.ComponentModel.DataAnnotations;

namespace SalesFlow.Api.Modules.Sales;

public record SaleItemRequest(
    [Range(1, int.MaxValue)] int ProductId,
    [Range(1, 1_000_000)] int Quantity);

public record CreateSaleRequest(
    [Required, MinLength(1, ErrorMessage = "A venda precisa ter pelo menos um item.")]
    List<SaleItemRequest> Items,
    int? CustomerId = null);

public record CancelSaleRequest(
    [Required, StringLength(200, MinimumLength = 3)] string Reason);

public record SaleFilter(
    DateOnly? From = null,
    DateOnly? To = null,
    SaleStatus? Status = null,
    int? CustomerId = null);

public record SaleItemResponse(
    int ProductId,
    string ProductName,
    int Quantity,
    decimal UnitPrice,
    decimal UnitCost,
    decimal Subtotal,
    decimal Profit);

public record SaleResponse(
    int Id,
    DateTime CreatedAt,
    SaleStatus Status,
    int SellerId,
    string SellerName,
    int? CustomerId,
    string? CustomerName,
    decimal TotalAmount,
    decimal TotalCost,
    decimal GrossProfit,
    DateTime? CancelledAt,
    string? CancelReason,
    List<SaleItemResponse> Items);
