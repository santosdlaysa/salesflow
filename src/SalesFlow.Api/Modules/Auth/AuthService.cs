using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SalesFlow.Api.Common;
using SalesFlow.Api.Data;
using SalesFlow.Api.Modules.Audit;

namespace SalesFlow.Api.Modules.Auth;

public class AuthService(
    AppDbContext db, TokenService tokenService, IPasswordHasher<User> passwordHasher, AuditService audit)
{
    public async Task<LoginResponse> LoginAsync(LoginRequest request)
    {
        string email = request.Email.Trim().ToLowerInvariant();
        User? user = await db.Users.FirstOrDefaultAsync(u => u.Email == email && u.IsActive);

        // Mesma mensagem para "usuário não existe" e "senha errada",
        // para não revelar quais e-mails estão cadastrados.
        if (user is null ||
            passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password)
                == PasswordVerificationResult.Failed)
        {
            throw new UnauthorizedException("E-mail ou senha inválidos.");
        }

        audit.Log(AuditActions.Login, AuditEntities.User, user.Id, "Login realizado", user.Id, user.Name);
        await db.SaveChangesAsync();

        (string token, DateTime expiresAt) = tokenService.Generate(user);
        return new LoginResponse(token, expiresAt, ToResponse(user));
    }

    public async Task<UserResponse> RegisterAsync(RegisterUserRequest request)
    {
        if (!Roles.IsValid(request.Role))
        {
            throw new BusinessRuleException($"Perfil inválido. Use '{Roles.Admin}' ou '{Roles.Seller}'.");
        }

        string email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email))
        {
            throw new ConflictException("Já existe um usuário com este e-mail.");
        }

        var user = new User { Name = request.Name.Trim(), Email = email, Role = request.Role };
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password);

        db.Users.Add(user);
        await audit.SaveWithLogAsync(() => user.Id, AuditActions.Create, AuditEntities.User,
            $"Usuário '{user.Name}' ({user.Role}) cadastrado");
        return ToResponse(user);
    }

    public async Task<List<UserResponse>> ListAsync()
        => await db.Users.AsNoTracking()
            .Where(u => u.IsActive)
            .OrderBy(u => u.Name)
            .Select(u => new UserResponse(u.Id, u.Name, u.Email, u.Role))
            .ToListAsync();

    public async Task<UserResponse> GetByIdAsync(int id)
    {
        User user = await db.Users.FindAsync(id)
            ?? throw new NotFoundException("Usuário não encontrado.");
        return ToResponse(user);
    }

    private static UserResponse ToResponse(User u) => new(u.Id, u.Name, u.Email, u.Role);
}
