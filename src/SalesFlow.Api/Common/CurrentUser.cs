using System.Security.Claims;

namespace SalesFlow.Api.Common;

/// <summary>Quem está fazendo a requisição (lido do token JWT).</summary>
public interface ICurrentUser
{
    int? Id { get; }
    string? Name { get; }
}

public class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    private ClaimsPrincipal? Principal => accessor.HttpContext?.User;

    public int? Id => int.TryParse(Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out int id) ? id : null;
    public string? Name => Principal?.FindFirstValue(ClaimTypes.Name);
}
