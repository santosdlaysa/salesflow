using SalesFlow.Api.Modules.Auth;
using SalesFlow.Api.Modules.Products;
using SalesFlow.Api.Modules.Sales;

namespace SalesFlow.Api.Modules.Stock;

public enum StockMovementType
{
    Entry,  // entrada (reposição, estoque inicial, estorno de venda)
    Exit    // saída (venda)
}

/// <summary>
/// Cada alteração de estoque gera uma movimentação — é o histórico/auditoria do estoque.
/// </summary>
public class StockMovement
{
    public int Id { get; set; }

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public StockMovementType Type { get; set; }
    public int Quantity { get; set; }

    // Saldo do produto logo após a movimentação
    public int StockAfter { get; set; }

    public string Reason { get; set; } = string.Empty;

    // Preenchido quando a movimentação veio de uma venda (ou do seu cancelamento)
    public int? SaleId { get; set; }
    public Sale? Sale { get; set; }

    // Quem fez a movimentação
    public int? UserId { get; set; }
    public User? User { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // "Factory methods": centralizam a regra de como o estoque muda.

    public static StockMovement Entry(Product product, int quantity, string reason, int? userId, Sale? sale = null)
    {
        product.StockQuantity += quantity;
        return new StockMovement
        {
            Product = product,
            Type = StockMovementType.Entry,
            Quantity = quantity,
            StockAfter = product.StockQuantity,
            Reason = reason,
            Sale = sale,
            UserId = userId
        };
    }

    public static StockMovement Exit(Product product, int quantity, Sale sale, int? userId)
    {
        product.StockQuantity -= quantity;
        return new StockMovement
        {
            Product = product,
            Type = StockMovementType.Exit,
            Quantity = quantity,
            StockAfter = product.StockQuantity,
            Reason = "Venda",
            Sale = sale,
            UserId = userId
        };
    }
}
