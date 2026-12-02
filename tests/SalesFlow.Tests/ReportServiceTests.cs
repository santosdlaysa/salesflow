using SalesFlow.Api.Common;
using SalesFlow.Api.Modules.Reports;
using SalesFlow.Api.Modules.Sales;

namespace SalesFlow.Tests;

public class ReportServiceTests
{
    [Fact]
    public async Task Financial_SumsCompletedSalesAndRanksTopProducts()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync(Roles.Admin);
        var capinha = await t.AddProductAsync();
        var pelicula = await t.AddProductAsync("Película", cost: 3.50m, price: 15m, stock: 50);

        await t.Sales.CreateAsync(new CreateSaleRequest([new SaleItemRequest(capinha.Id, 5)]), user.Id);
        await t.Sales.CreateAsync(new CreateSaleRequest(
            [new SaleItemRequest(capinha.Id, 2), new SaleItemRequest(pelicula.Id, 10)]), user.Id);

        // Venda cancelada: não pode entrar nos totais
        SaleResponse cancelled = await t.Sales.CreateAsync(
            new CreateSaleRequest([new SaleItemRequest(capinha.Id, 10)]), user.Id);
        await t.Sales.CancelAsync(cancelled.Id, new CancelSaleRequest("Teste"), user.Id);

        FinancialReportResponse report = await t.Reports.GetFinancialAsync(null, null);

        // Capinha: 7 × 20 = 140 (custo 56) | Película: 10 × 15 = 150 (custo 35)
        Assert.Equal(2, report.SalesCount);
        Assert.Equal(1, report.CancelledCount);
        Assert.Equal(17, report.ItemsSold);
        Assert.Equal(290m, report.Revenue);
        Assert.Equal(91m, report.TotalCost);
        Assert.Equal(199m, report.GrossProfit);
        Assert.Equal(68.62m, report.MarginPercent);
        Assert.Equal(145m, report.AverageTicket);

        Assert.Equal("Película", report.TopProducts[0].ProductName);
        Assert.Equal(10, report.TopProducts[0].QuantitySold);
        Assert.Equal(7, report.TopProducts[1].QuantitySold);
    }

    [Fact]
    public async Task Financial_NoSales_ReturnsZeros()
    {
        await using var t = new TestDb();

        FinancialReportResponse report = await t.Reports.GetFinancialAsync(null, null);

        Assert.Equal(0, report.SalesCount);
        Assert.Equal(0m, report.Revenue);
        Assert.Equal(0m, report.MarginPercent);
        Assert.Empty(report.TopProducts);
    }

    [Fact]
    public async Task SalesByPeriod_Day_FillsDaysWithoutSales()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();
        await t.Sales.CreateAsync(new CreateSaleRequest([new SaleItemRequest(product.Id, 2)]), user.Id);

        DateOnly today = t.Time.Today;
        var result = await t.Reports.GetSalesByPeriodAsync(today.AddDays(-6), today, ReportGrouping.Day);

        Assert.Equal(7, result.Count);
        Assert.Equal(today.ToString("yyyy-MM-dd"), result[^1].Period);
        Assert.Equal(40m, result[^1].Revenue);
        Assert.All(result.SkipLast(1), r => Assert.Equal(0, r.SalesCount));
    }

    [Fact]
    public async Task SalesByPeriod_Month_GroupsByMonth()
    {
        await using var t = new TestDb();
        var user = await t.AddUserAsync();
        var product = await t.AddProductAsync();
        await t.Sales.CreateAsync(new CreateSaleRequest([new SaleItemRequest(product.Id, 1)]), user.Id);
        await t.Sales.CreateAsync(new CreateSaleRequest([new SaleItemRequest(product.Id, 1)]), user.Id);

        DateOnly today = t.Time.Today;
        var result = await t.Reports.GetSalesByPeriodAsync(today.AddMonths(-2), today, ReportGrouping.Month);

        Assert.Equal(3, result.Count);
        Assert.Equal(2, result[^1].SalesCount);
        Assert.Equal(today.ToString("yyyy-MM"), result[^1].Period);
    }

    [Fact]
    public void TimeZone_LocalDayIsConvertedToUtcRange()
    {
        var time = new TestDb("America/Boa_Vista").Time;  // UTC-4, sem horário de verão

        (DateTime? start, DateTime? end) = time.ToUtcRange(new DateOnly(2026, 12, 2), new DateOnly(2026, 12, 2));

        Assert.Equal(new DateTime(2026, 12, 2, 4, 0, 0, DateTimeKind.Utc), start);
        Assert.Equal(new DateTime(2026, 12, 3, 4, 0, 0, DateTimeKind.Utc), end);
    }

    [Fact]
    public void TimeZone_FromAfterTo_Throws()
    {
        var time = new TestDb().Time;
        Assert.Throws<BusinessRuleException>(() =>
            time.ToUtcRange(new DateOnly(2026, 12, 10), new DateOnly(2026, 12, 1)));
    }
}
