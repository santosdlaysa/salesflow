using SalesFlow.Api.Modules.Categories;

namespace SalesFlow.Api.Modules.Products;

// Entidade = tabela no banco (como um "model" do Prisma).
public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    public int? CategoryId { get; set; }
    public Category? Category { get; set; }

    // decimal é o tipo certo para dinheiro (double tem erros de arredondamento)
    public decimal CostPrice { get; set; }
    public decimal SalePrice { get; set; }

    // Só muda via vendas e movimentações de estoque — nunca diretamente pelo PUT.
    public int StockQuantity { get; set; }

    // Exclusão lógica: produtos vendidos precisam continuar existindo no histórico.
    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public decimal UnitProfit => SalePrice - CostPrice;

    /// <summary>
    /// Regra do Desafio 01: quantidade positiva e estoque suficiente.
    /// </summary>
    public bool CanSell(int quantity) => IsActive && quantity > 0 && quantity <= StockQuantity;
}
