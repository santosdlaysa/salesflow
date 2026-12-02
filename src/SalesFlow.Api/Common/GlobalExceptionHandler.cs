using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace SalesFlow.Api.Common;

/// <summary>
/// Captura exceções não tratadas e devolve uma resposta padronizada (ProblemDetails / RFC 9457).
/// Equivalente a um ExceptionFilter global no NestJS.
/// </summary>
public class GlobalExceptionHandler(
    IProblemDetailsService problemDetailsService,
    ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        (int status, string title, string detail) = exception switch
        {
            NotFoundException e => (StatusCodes.Status404NotFound, "Não encontrado", e.Message),
            BusinessRuleException e => (StatusCodes.Status400BadRequest, "Regra de negócio violada", e.Message),
            ConflictException e => (StatusCodes.Status409Conflict, "Conflito", e.Message),
            UnauthorizedException e => (StatusCodes.Status401Unauthorized, "Não autorizado", e.Message),

            // CHECK constraint do PostgreSQL (estoque >= 0) — acontece se duas vendas
            // simultâneas tentarem consumir a mesma última unidade.
            DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.CheckViolation } }
                => (StatusCodes.Status409Conflict, "Conflito de estoque",
                    "O estoque mudou durante a operação. Tente novamente."),

            _ => (StatusCodes.Status500InternalServerError, "Erro interno",
                  "Ocorreu um erro inesperado.")
        };

        if (status == StatusCodes.Status500InternalServerError)
        {
            logger.LogError(exception, "Erro não tratado");
        }

        httpContext.Response.StatusCode = status;

        return await problemDetailsService.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = httpContext,
            Exception = exception,
            ProblemDetails = new ProblemDetails { Status = status, Title = title, Detail = detail }
        });
    }
}
