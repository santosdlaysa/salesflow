using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SalesFlow.Api.Common;

namespace SalesFlow.Api.Modules.Auth;

[ApiController]
[Route("api/users")]
[Produces("application/json")]
[Authorize(Roles = Roles.Admin)]
public class UsersController(AuthService authService) : ControllerBase
{
    /// <summary>Lista os usuários ativos (Admin).</summary>
    [HttpGet]
    public async Task<ActionResult<List<UserResponse>>> List()
        => Ok(await authService.ListAsync());
}
