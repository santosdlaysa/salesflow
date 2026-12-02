using Microsoft.EntityFrameworkCore;

namespace SalesFlow.Api.Common;

/// <summary>Parâmetros de paginação lidos da query string: ?page=1&amp;pageSize=20</summary>
public class PageRequest
{
    public const int MaxPageSize = 100;

    private int _page = 1;
    private int _pageSize = 20;

    public int Page
    {
        get => _page;
        set => _page = value < 1 ? 1 : value;
    }

    public int PageSize
    {
        get => _pageSize;
        set => _pageSize = Math.Clamp(value, 1, MaxPageSize);
    }

    public PageRequest() { }

    public PageRequest(int page, int pageSize)
    {
        Page = page;
        PageSize = pageSize;
    }
}

/// <summary>Resposta paginada padrão de todas as listagens.</summary>
public record PagedResult<T>(List<T> Items, int Page, int PageSize, int TotalItems, int TotalPages)
{
    /// <summary>Converte os itens mantendo os dados de paginação (como um .map no JS).</summary>
    public PagedResult<TOut> Map<TOut>(Func<T, TOut> selector)
        => new(Items.Select(selector).ToList(), Page, PageSize, TotalItems, TotalPages);
}

public static class PagingExtensions
{
    /// <summary>Executa COUNT + SELECT com OFFSET/LIMIT no banco.</summary>
    public static async Task<PagedResult<T>> ToPagedAsync<T>(this IQueryable<T> query, PageRequest request)
    {
        int total = await query.CountAsync();
        List<T> items = await query
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToListAsync();

        int totalPages = (int)Math.Ceiling(total / (double)request.PageSize);
        return new PagedResult<T>(items, request.Page, request.PageSize, total, totalPages);
    }
}
