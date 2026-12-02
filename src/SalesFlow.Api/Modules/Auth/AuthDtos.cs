using System.ComponentModel.DataAnnotations;

namespace SalesFlow.Api.Modules.Auth;

// DTOs = objetos de entrada/saída da API (como os DTOs do NestJS com class-validator).
// Os atributos [Required], [EmailAddress] etc. são validados automaticamente pelo [ApiController].

public record LoginRequest(
    [Required, EmailAddress] string Email,
    [Required] string Password);

public record RegisterUserRequest(
    [Required, StringLength(100, MinimumLength = 2)] string Name,
    [Required, EmailAddress] string Email,
    [Required, StringLength(100, MinimumLength = 8)] string Password,
    [Required] string Role);

public record UserResponse(int Id, string Name, string Email, string Role);

public record LoginResponse(string Token, DateTime ExpiresAt, UserResponse User);
