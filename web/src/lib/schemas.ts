import { z } from 'zod'

// Blocos reutilizáveis para os schemas dos formulários.
// Os campos do formulário são sempre strings (como o <input> entrega);
// o schema valida e converte para o tipo que a API espera.

/** Converte "12,50" ou "12.50" em 12.5 (aceita separador de milhar pt-BR: "1.234,56"). */
export function parseDecimal(value: string): number {
  const v = value.trim()
  if (v === '') return Number.NaN
  const normalized = v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v
  return Number(normalized)
}

export const requiredText = (message = 'Campo obrigatório.') => z.string().trim().min(1, message)

/** Texto opcional: string vazia vira null. */
export const optionalText = () =>
  z
    .string()
    .trim()
    .transform((v) => (v === '' ? null : v))

/** Valor monetário obrigatório, >= 0, com até 2 casas. */
export const money = () =>
  z
    .string()
    .min(1, 'Informe um valor.')
    .transform(parseDecimal)
    .pipe(z.number({ error: 'Valor inválido.' }).min(0, 'Não pode ser negativo.'))
    .transform((n) => Math.round(n * 100) / 100)

/** Inteiro com mínimo configurável. */
export const integer = (min: number, minMessage: string) =>
  z
    .string()
    .min(1, 'Informe a quantidade.')
    .transform((v) => Number(v))
    .pipe(z.number({ error: 'Número inválido.' }).int('Use um número inteiro.').min(min, minMessage))

/** id opcional vindo de um <select> ("" = nenhum). */
export const optionalId = () =>
  z.string().transform((v) => (v === '' ? null : Number(v)))

/** id obrigatório vindo de um <select> ou picker. */
export const requiredId = (message: string) =>
  z
    .string()
    .min(1, message)
    .transform((v) => Number(v))
