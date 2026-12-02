import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { SalesByPeriod } from '@/api'
import { formatCurrency, formatNumber, formatPeriod } from '@/lib/format'

// Cores das séries (paleta categórica validada para daltonismo; ver index.css).
const REVENUE_COLOR = 'var(--color-chart-1)'
const PROFIT_COLOR = 'var(--color-chart-2)'

const compactCurrency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  maximumFractionDigits: 1,
})

/** Faturamento e lucro bruto por período — mesma unidade (R$), um único eixo. */
export function SalesChart({ data }: { data: SalesByPeriod[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="period"
            tickFormatter={formatPeriod}
            tick={{ fontSize: 12, fill: '#64748b' }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
            minTickGap={16}
          />
          <YAxis
            tickFormatter={(v: number) => compactCurrency.format(v)}
            tick={{ fontSize: 12, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
            width={72}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#94a3b8', strokeDasharray: '4 4' }} />
          <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, color: '#475569' }} />
          <Line
            type="monotone"
            dataKey="revenue"
            name="Faturamento"
            stroke={REVENUE_COLOR}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="grossProfit"
            name="Lucro bruto"
            stroke={PROFIT_COLOR}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

type TooltipProps = {
  active?: boolean
  label?: string | number
  payload?: ReadonlyArray<{ payload?: SalesByPeriod }>
}

function ChartTooltip({ active, payload, label }: TooltipProps) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-slate-900">{formatPeriod(String(label))}</p>
      <TooltipRow color={REVENUE_COLOR} label="Faturamento" value={formatCurrency(row.revenue)} />
      <TooltipRow color={PROFIT_COLOR} label="Lucro bruto" value={formatCurrency(row.grossProfit)} />
      <p className="mt-1 text-slate-500">{formatNumber(row.salesCount)} venda(s)</p>
    </div>
  )
}

function TooltipRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <p className="flex items-center gap-2 text-slate-600">
      <span className="h-0.5 w-3 rounded" style={{ backgroundColor: color }} aria-hidden />
      {label}: <span className="ml-auto font-medium text-slate-900 tabular-nums">{value}</span>
    </p>
  )
}
