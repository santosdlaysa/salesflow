using SalesFlow.Api.Common;
using SalesFlow.Api.Modules.Auth;
using SalesFlow.Api.Modules.Customers;
using SalesFlow.Api.Modules.Products;

namespace SalesFlow.Api.Modules.Sales;

public enum SaleStatus
{
    Completed,
    Cancelled
}

public class Sale
{
    public int Id { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public SaleStatus Status { get; set; } = SaleStatus.Completed;

    // Vendedor que registrou a venda
    public int UserId { get; set; }
    public User User { get; set; } = null!;

    // Cliente é opcional (venda de balcão)
    public int? CustomerId { get; set; }
    public Customer? Customer { get; set; }

    public List<SaleItem> Items { get; set; } = [];

    // Totais gravados no momento da venda (Desafio 01: valor total, custo total, lucro bruto)
    public decimal TotalAmount { get; set; }
    public decimal TotalCost { get; set; }
    public decimal GrossProfit { get; set; }

    // Cancelamento
    public DateTime? CancelledAt { get; set; }
    public string? CancelReason { get; set; }
    public int? CancelledByUserId { get; set; }

    public void AddItem(Product product, int quantity)
    {
        var item = new SaleItem
        {
            Product = product,
            Quantity = quantity,
            // Guardamos os preços da época: se o produto mudar de preço depois,
            // a venda antiga continua com os valores corretos.
            UnitPrice = product.SalePrice,
            UnitCost = product.CostPrice
        };
        Items.Add(item);

        TotalAmount += item.Subtotal;
        TotalCost += item.TotalCost;
        GrossProfit = TotalAmount - TotalCost;
    }

    public void Cancel(string reason, int userId)
    {
        if (Status == SaleStatus.Cancelled)
        {
            throw new BusinessRuleException($"A venda {Id} já está cancelada.");
        }

        Status = SaleStatus.Cancelled;
        CancelledAt = DateTime.UtcNow;
        CancelReason = reason;
        CancelledByUserId = userId;
    }
}

public class SaleItem
{
    public int Id { get; set; }

    public int SaleId { get; set; }
    public Sale Sale { get; set; } = null!;

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;

    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal UnitCost { get; set; }

    public decimal Subtotal => Quantity * UnitPrice;
    public decimal TotalCost => Quantity * UnitCost;
}
