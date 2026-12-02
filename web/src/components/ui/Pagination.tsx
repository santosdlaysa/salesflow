import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PagedResult } from '@/api'
import { formatNumber } from '@/lib/format'
import { Button } from './Button'

type PaginationProps = {
  data: Pick<PagedResult<unknown>, 'page' | 'pageSize' | 'totalItems' | 'totalPages'>
  onPageChange: (page: number) => void
  /** true enquanto a próxima página está carregando. */
  loading?: boolean
}

export function Pagination({ data, onPageChange, loading }: PaginationProps) {
  const { page, pageSize, totalItems, totalPages } = data
  if (totalItems === 0) return null

  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, totalItems)

  return (
    <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm text-slate-600 sm:flex-row">
      <span>
        {formatNumber(first)}–{formatNumber(last)} de {formatNumber(totalItems)}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1 || loading}
          aria-label="Página anterior"
        >
          <ChevronLeft className="size-4" />
        </Button>
        <span className="min-w-24 text-center">
          Página {page} de {Math.max(totalPages, 1)}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages || loading}
          aria-label="Próxima página"
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}
