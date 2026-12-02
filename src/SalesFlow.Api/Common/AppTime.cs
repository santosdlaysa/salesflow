using Microsoft.Extensions.Options;

namespace SalesFlow.Api.Common;

public class AppOptions
{
    public const string SectionName = "App";

    /// <summary>Fuso usado para interpretar filtros de data e agrupar relatórios.</summary>
    public string TimeZone { get; set; } = "America/Boa_Vista";
}

/// <summary>
/// Centraliza conversões de data: o banco guarda tudo em UTC, mas "dia 02/12"
/// para a loja significa o dia no fuso local.
/// </summary>
public class AppTime
{
    public TimeZoneInfo TimeZone { get; }

    public AppTime(IOptions<AppOptions> options)
    {
        TimeZone = TimeZoneInfo.TryFindSystemTimeZoneById(options.Value.TimeZone, out TimeZoneInfo? tz)
            ? tz
            : TimeZoneInfo.Utc;
    }

    /// <summary>Data de hoje no fuso da loja.</summary>
    public DateOnly Today => DateOnly.FromDateTime(ToLocal(DateTime.UtcNow));

    public DateTime ToLocal(DateTime utc)
        => TimeZoneInfo.ConvertTimeFromUtc(DateTime.SpecifyKind(utc, DateTimeKind.Utc), TimeZone);

    /// <summary>
    /// Converte um período em datas locais (inclusivo) para um intervalo UTC [início, fim).
    /// Ex. (Boa Vista, UTC-4): 02/12 → [02/12 04:00 UTC, 03/12 04:00 UTC).
    /// </summary>
    public (DateTime? Start, DateTime? End) ToUtcRange(DateOnly? from, DateOnly? to)
    {
        if (from is not null && to is not null && from > to)
        {
            throw new BusinessRuleException("A data inicial deve ser menor ou igual à data final.");
        }

        return (from is null ? null : LocalMidnightToUtc(from.Value),
                to is null ? null : LocalMidnightToUtc(to.Value.AddDays(1)));
    }

    private DateTime LocalMidnightToUtc(DateOnly date)
        => TimeZoneInfo.ConvertTimeToUtc(date.ToDateTime(TimeOnly.MinValue, DateTimeKind.Unspecified), TimeZone);
}
