namespace SalesFlow.Api.Common;

// Exceções de domínio: os services lançam, o GlobalExceptionHandler converte em HTTP.
// (Parecido com o HttpException / NotFoundException do NestJS.)

/// <summary>Recurso não encontrado → 404.</summary>
public class NotFoundException(string message) : Exception(message);

/// <summary>Regra de negócio violada (ex.: estoque insuficiente) → 400.</summary>
public class BusinessRuleException(string message) : Exception(message);

/// <summary>Conflito com dado existente (ex.: e-mail já cadastrado) → 409.</summary>
public class ConflictException(string message) : Exception(message);

/// <summary>Credenciais inválidas → 401.</summary>
public class UnauthorizedException(string message) : Exception(message);
