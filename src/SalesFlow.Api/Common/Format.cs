using System.Globalization;

namespace SalesFlow.Api.Common;

public static class Format
{
    private static readonly CultureInfo PtBr = CultureInfo.GetCultureInfo("pt-BR");

    /// <summary>R$ 1.234,56 — independente da cultura do servidor (ex.: container Linux).</summary>
    public static string Money(decimal value) => value.ToString("C", PtBr);
}
