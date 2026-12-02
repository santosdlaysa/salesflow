using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SalesFlow.Api.Common;

namespace SalesFlow.Api.Modules.Reports;

[ApiController]
[Route("api/reports")]
[Produces("application/json")]
[Authorize(Roles = Roles.Admin)]
public class ReportsController(ReportService reportService) : ControllerBase
{
    /// <summary>
    /// Faturamento, custos, lucro bruto, margem, ticket médio e top 5 produtos.
    /// Filtro opcional por período (yyyy-MM-dd).
    /// </summary>
    [HttpGet("financial")]
    public async Task<ActionResult<FinancialReportResponse>> Financial(
        [FromQuery] DateOnly? from, [FromQuery] DateOnly? to)
        => Ok(await reportService.GetFinancialAsync(from, to));

    /// <summary>Vendas agrupadas por dia ou mês (padrão: últimos 30 dias, por dia).</summary>
    [HttpGet("sales-by-period")]
    public async Task<ActionResult<List<SalesByPeriodResponse>>> SalesByPeriod(
        [FromQuery] DateOnly? from, [FromQuery] DateOnly? to,
        [FromQuery] ReportGrouping groupBy = ReportGrouping.Day)
        => Ok(await reportService.GetSalesByPeriodAsync(from, to, groupBy));

    /// <summary>Produtos mais vendidos no período.</summary>
    [HttpGet("top-products")]
    public async Task<ActionResult<List<TopProductResponse>>> TopProducts(
        [FromQuery] DateOnly? from, [FromQuery] DateOnly? to, [FromQuery] int limit = 10)
        => Ok(await reportService.GetTopProductsAsync(from, to, limit));
}
