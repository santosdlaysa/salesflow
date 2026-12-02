import { AlertTriangle } from 'lucide-react'
import { LOW_STOCK_THRESHOLD, type SaleStatus, type StockMovementType } from '@/api'
import { Badge } from '@/components/ui/Badge'
import { formatNumber } from '@/lib/format'

export function SaleStatusBadge({ status }: { status: SaleStatus }) {
  return status === 'Completed' ? <Badge tone="green">Concluída</Badge> : <Badge tone="red">Cancelada</Badge>
}

/** Quantidade em estoque com alerta visual quando baixa (≤ 5) ou zerada. */
export function StockBadge({ quantity }: { quantity: number }) {
  if (quantity <= 0) {
    return (
      <Badge tone="red">
        <AlertTriangle className="size-3" aria-hidden /> Sem estoque
      </Badge>
    )
  }
  if (quantity <= LOW_STOCK_THRESHOLD) {
    return (
      <Badge tone="amber">
        <AlertTriangle className="size-3" aria-hidden /> {formatNumber(quantity)} un. (baixo)
      </Badge>
    )
  }
  return <Badge tone="gray">{formatNumber(quantity)} un.</Badge>
}

export function MovementTypeBadge({ type }: { type: StockMovementType }) {
  return type === 'Entry' ? <Badge tone="green">Entrada</Badge> : <Badge tone="blue">Saída</Badge>
}
