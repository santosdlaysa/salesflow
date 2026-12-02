using System.ComponentModel.DataAnnotations;

namespace SalesFlow.Api.Modules.Customers;

public class Customer
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;

    /// <summary>CPF (11 dígitos) ou CNPJ (14 dígitos), só números.</summary>
    public string? Document { get; set; }

    public string? Email { get; set; }
    public string? Phone { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}

public record CustomerRequest(
    [Required, StringLength(120, MinimumLength = 2)] string Name,
    [StringLength(20)] string? Document,
    [EmailAddress, StringLength(200)] string? Email,
    [StringLength(20)] string? Phone);

public record CustomerResponse(
    int Id, string Name, string? Document, string? Email, string? Phone,
    DateTime CreatedAt, DateTime? UpdatedAt)
{
    public static CustomerResponse From(Customer c)
        => new(c.Id, c.Name, c.Document, c.Email, c.Phone, c.CreatedAt, c.UpdatedAt);
}

public record CustomerDetailResponse(
    int Id, string Name, string? Document, string? Email, string? Phone,
    DateTime CreatedAt, DateTime? UpdatedAt,
    int PurchaseCount, decimal TotalSpent, DateTime? LastPurchaseAt);
