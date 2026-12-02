using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Data;
using SalesFlow.Api.Modules.Sales;

namespace SalesFlow.Api.Modules.Reports;

/// <summary>Relatórios. Vendas canceladas não entram nos totais.</summary>
public class ReportService(AppDbContext db, AppTime time)
{
    public async Task<FinancialReportResponse> GetFinancialAsync(DateOnly? from, DateOnly? to)
    {
        (DateTime? start, DateTime? end) = time.ToUtcRange(from, to);

        IQueryable<Sale> all = FilterByDate(db.Sales.AsNoTracking(), start, end);
        IQueryable<Sale> completed = all.Where(s => s.Status == SaleStatus.Completed);

        // Cada linha abaixo vira um SELECT com SUM/COUNT no banco.
        int salesCount = await completed.CountAsync();
        int cancelledCount = await all.CountAsync(s => s.Status == SaleStatus.Cancelled);
        decimal revenue = await completed.SumAsync(s => s.TotalAmount);
        decimal totalCost = await completed.SumAsync(s => s.TotalCost);
        int itemsSold = await CompletedItems(start, end).SumAsync(i => i.Quantity);

        decimal grossProfit = revenue - totalCost;
        decimal margin = revenue == 0 ? 0 : Math.Round(grossProfit / revenue * 100, 2);
        decimal averageTicket = salesCount == 0 ? 0 : Math.Round(revenue / salesCount, 2);

        return new FinancialReportResponse(
            from, to, salesCount, itemsSold, revenue, totalCost, grossProfit,
            margin, averageTicket, cancelledCount, await GetTopProductsAsync(from, to, 5));
    }

    public async Task<List<TopProductResponse>> GetTopProductsAsync(DateOnly? from, DateOnly? to, int limit)
    {
        limit = Math.Clamp(limit, 1, 50);
        (DateTime? start, DateTime? end) = time.ToUtcRange(from, to);

        // Agrupa por produto no banco (GROUP BY)...
        var ranking = await CompletedItems(start, end)
            .GroupBy(i => i.ProductId)
            .Select(g => new
            {
                ProductId = g.Key,
                QuantitySold = g.Sum(i => i.Quantity),
                Revenue = g.Sum(i => i.Quantity * i.UnitPrice)
            })
            .OrderByDescending(p => p.QuantitySold)
            .ThenByDescending(p => p.Revenue)
            .Take(limit)
            .ToListAsync();

        // ...e depois busca os nomes desses produtos
        List<int> ids = ranking.Select(r => r.ProductId).ToList();
        Dictionary<int, string> names = await db.Products
            .Where(p => ids.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p.Name);

        return ranking
            .Select(r => new TopProductResponse(r.ProductId, names[r.ProductId], r.QuantitySold, Math.Round(r.Revenue, 2)))
            .ToList();
    }

    public async Task<List<SalesByPeriodResponse>> GetSalesByPeriodAsync(
        DateOnly? from, DateOnly? to, ReportGrouping groupBy)
    {
        // Sem datas: últimos 30 dias
        DateOnly end = to ?? time.Today;
        DateOnly start = from ?? end.AddDays(-29);

        if (groupBy == ReportGrouping.Day && end.DayNumber - start.DayNumber > 366)
        {
            throw new BusinessRuleException("Para agrupar por dia, use um período de até 1 ano.");
        }

        (DateTime? startUtc, DateTime? endUtc) = time.ToUtcRange(start, end);

        // Busca só as colunas necessárias e agrupa em memória, pois o "dia"
        // depende do fuso da loja (America/Boa_Vista), não do UTC do banco.
        var sales = await db.Sales.AsNoTracking()
            .Where(s => s.Status == SaleStatus.Completed && s.CreatedAt >= startUtc && s.CreatedAt < endUtc)
            .Select(s => new { s.CreatedAt, s.TotalAmount, s.TotalCost, s.GrossProfit })
            .ToListAsync();

        string Key(DateOnly d) => groupBy == ReportGrouping.Day ? d.ToString("yyyy-MM-dd") : d.ToString("yyyy-MM");

        var totals = sales
            .GroupBy(s => Key(DateOnly.FromDateTime(time.ToLocal(s.CreatedAt))))
            .ToDictionary(g => g.Key, g => new SalesByPeriodResponse(
                g.Key, g.Count(), g.Sum(s => s.TotalAmount), g.Sum(s => s.TotalCost), g.Sum(s => s.GrossProfit)));

        // Preenche os períodos sem venda com zero (bom para gráficos)
        var result = new List<SalesByPeriodResponse>();
        for (DateOnly d = groupBy == ReportGrouping.Day ? start : new DateOnly(start.Year, start.Month, 1);
             d <= end;
             d = groupBy == ReportGrouping.Day ? d.AddDays(1) : d.AddMonths(1))
        {
            string key = Key(d);
            result.Add(totals.GetValueOrDefault(key) ?? new SalesByPeriodResponse(key, 0, 0, 0, 0));
        }
        return result;
    }

    private static IQueryable<Sale> FilterByDate(IQueryable<Sale> query, DateTime? start, DateTime? end)
    {
        if (start is not null) query = query.Where(s => s.CreatedAt >= start);
        if (end is not null) query = query.Where(s => s.CreatedAt < end);
        return query;
    }

    private IQueryable<SaleItem> CompletedItems(DateTime? start, DateTime? end)
    {
        IQueryable<SaleItem> items = db.SaleItems.AsNoTracking()
            .Where(i => i.Sale.Status == SaleStatus.Completed);
        if (start is not null) items = items.Where(i => i.Sale.CreatedAt >= start);
        if (end is not null) items = items.Where(i => i.Sale.CreatedAt < end);
        return items;
    }
}
