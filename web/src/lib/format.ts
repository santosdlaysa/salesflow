// Formatação pt-BR. Instâncias de Intl são criadas uma vez e reutilizadas.

export const TIME_ZONE = 'America/Boa_Vista'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const integer = new Intl.NumberFormat('pt-BR')
const percent = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const dateTime = new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, dateStyle: 'short', timeStyle: 'short' })
const dateOnly = new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, dateStyle: 'short' })

export const formatCurrency = (value: number) => currency.format(value)
export const formatNumber = (value: number) => integer.format(value)
/** `marginPercent` já vem em pontos percentuais (ex.: 42.5 → "42,5%"). */
export const formatPercent = (value: number) => `${percent.format(value)}%`

export const formatDateTime = (iso: string | null | undefined) => (iso ? dateTime.format(new Date(iso)) : '—')
export const formatDate = (iso: string | null | undefined) => (iso ? dateOnly.format(new Date(iso)) : '—')

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** Rótulo de período dos relatórios: "2026-12-02" → "02/12"; "2026-12" → "dez/26". */
export function formatPeriod(period: string): string {
  const [year, month, day] = period.split('-')
  if (day) return `${day}/${month}`
  return `${MONTHS[Number(month) - 1] ?? month}/${year.slice(2)}`
}

/** CPF (11 dígitos) ou CNPJ (14 dígitos) com máscara; outros valores voltam como estão. */
export function formatDocument(document: string | null | undefined): string {
  if (!document) return '—'
  const d = document.replace(/\D/g, '')
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5')
  return document
}

export const onlyDigits = (value: string) => value.replace(/\D/g, '')
