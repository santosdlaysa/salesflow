namespace SalesFlow.Api.Modules.Auth;

/// <summary>Configurações do JWT, lidas da seção "Jwt" do appsettings.</summary>
public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "SalesFlow";
    public string Audience { get; set; } = "SalesFlow";

    // Chave secreta (mínimo 32 caracteres para HS256).
    // Em produção, defina pela variável de ambiente Jwt__Key — nunca no código.
    public string Key { get; set; } = string.Empty;

    public int ExpirationMinutes { get; set; } = 120;
}
