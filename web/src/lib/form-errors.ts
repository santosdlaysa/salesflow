import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/api'

/**
 * Converte um erro da API em erros do react-hook-form.
 *
 * O ASP.NET devolve `errors` com chaves em PascalCase ("Name", "CostPrice").
 * Cada chave que corresponde a um campo do formulário vira um erro nesse campo;
 * o resto vira uma mensagem geral, retornada para ser exibida acima do formulário.
 */
export function applyApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (!(error instanceof ApiError)) {
    return error instanceof Error ? error.message : 'Erro inesperado.'
  }

  const leftovers: string[] = []
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const field = fields.find((f) => f.toLowerCase() === key.toLowerCase())
    if (field) {
      setError(field, { type: 'server', message: messages.join(' ') })
    } else {
      leftovers.push(...messages)
    }
  }

  if (leftovers.length > 0) return leftovers.join(' ')
  if (Object.keys(error.fieldErrors).length > 0) return null
  return error.message
}

/** Mensagem amigável para qualquer erro (ApiError usa `detail`). */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Erro inesperado.'
}
