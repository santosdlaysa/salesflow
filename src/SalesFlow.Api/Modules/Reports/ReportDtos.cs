namespace SalesFlow.Api.Modules.Reports;

public enum ReportGrouping
{
    Day,
    Month
}

public record TopProductResponse(int ProductId, string ProductName, int QuantitySold, decimal Revenue);

public record FinancialReportResponse(
    DateOnly? From,
    DateOnly? To,
    int SalesCount,
    int ItemsSold,
    decimal Revenue,       // faturamento
    decimal TotalCost,     // custo dos produtos vendidos
    decimal GrossProfit,   // lucro bruto
    decimal MarginPercent, // margem bruta (%)
    decimal AverageTicket, // ticket médio
    int CancelledCount,    // vendas canceladas no período
    List<TopProductResponse> TopProducts);

public record SalesByPeriodResponse(
    string Period,         // "2026-12-02" ou "2026-12"
    int SalesCount,
    decimal Revenue,
    decimal TotalCost,
    decimal GrossProfit);
