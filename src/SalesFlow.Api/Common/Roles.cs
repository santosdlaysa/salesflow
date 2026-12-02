using System.Security.Claims;

namespace SalesFlow.Api.Common;

/// <summary>Perfis de acesso do sistema.</summary>
public static class Roles
{
    public const string Admin = "Admin";
    public const string Seller = "Seller";

    // Para usar em [Authorize(Roles = Roles.AdminOrSeller)]
    public const string AdminOrSeller = Admin + "," + Seller;

    public static bool IsValid(string role) => role is Admin or Seller;
}

public static class ClaimsPrincipalExtensions
{
    /// <summary>Lê o id do usuário logado a partir do token JWT.</summary>
    public static int GetUserId(this ClaimsPrincipal user)
    {
        string? value = user.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(value, out int id)
            ? id
            : throw new UnauthorizedException("Token sem identificação de usuário.");
    }
}
