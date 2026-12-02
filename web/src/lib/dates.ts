import { TIME_ZONE } from './format'

// A API interpreta filtros `yyyy-MM-dd` no fuso America/Boa_Vista,
// então calculamos "hoje" nesse fuso (e não no fuso do navegador).
// O locale en-CA formata datas exatamente como yyyy-MM-dd.
const isoDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export const toIsoDate = (date: Date) => isoDate.format(date)

export const today = () => toIsoDate(new Date())

/** Data de N dias atrás (yyyy-MM-dd). */
export function daysAgo(days: number): string {
  return toIsoDate(new Date(Date.now() - days * 24 * 60 * 60 * 1000))
}

/** Primeiro dia do mês atual (yyyy-MM-dd). */
export function startOfMonth(): string {
  return `${today().slice(0, 8)}01`
}
