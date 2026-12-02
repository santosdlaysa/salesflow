namespace SalesFlow.Api.Modules.Auth;

public class User
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;

    // Nunca guardamos a senha em texto puro, só o hash.
    public string PasswordHash { get; set; } = string.Empty;

    public string Role { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
