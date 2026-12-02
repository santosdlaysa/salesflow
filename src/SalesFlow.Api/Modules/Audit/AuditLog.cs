namespace SalesFlow.Api.Modules.Audit;

/// <summary>Registro de "quem fez o quê e quando" no sistema.</summary>
public class AuditLog
{
    public int Id { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public int? UserId { get; set; }

    // Guardamos o nome da época: se o usuário mudar de nome, o log não muda.
    public string? UserName { get; set; }

    public string Action { get; set; } = string.Empty;
    public string Entity { get; set; } = string.Empty;
    public int? EntityId { get; set; }
    public string? Details { get; set; }
}

public static class AuditActions
{
    public const string Create = "Create";
    public const string Update = "Update";
    public const string Delete = "Delete";
    public const string Cancel = "Cancel";
    public const string Replenish = "Replenish";
    public const string Login = "Login";
}

public static class AuditEntities
{
    public const string Product = "Product";
    public const string Category = "Category";
    public const string Customer = "Customer";
    public const string Sale = "Sale";
    public const string Stock = "Stock";
    public const string User = "User";
}
