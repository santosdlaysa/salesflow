import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  Ban,
  DollarSign,
  Percent,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import { reportKeys, reportsApi, type GroupBy } from '@/api'
import { StatCard } from '@/components/domain/StatCard'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Field, Input, Select } from '@/components/ui/form'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState, ErrorState, LoadingState, QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { daysAgo, today } from '@/lib/dates'
import { formatCurrency, formatNumber, formatPercent } from '@/lib/format'
import { SalesChart } from './SalesChart'

export function DashboardPage() {
  // Padrão: últimos 30 dias (incluindo hoje).
  const [from, setFrom] = useState(() => daysAgo(29))
  const [to, setTo] = useState(today)
  const [groupBy, setGroupBy] = useState<GroupBy>('day')

  const range = { from: from || undefined, to: to || undefined }
  const financial = useQuery({
    queryKey: reportKeys.financial(range),
    queryFn: () => reportsApi.financial(range),
    placeholderData: keepPreviousData,
  })
  const chartParams = { ...range, groupBy }
  const byPeriod = useQuery({
    queryKey: reportKeys.salesByPeriod(chartParams),
    queryFn: () => reportsApi.salesByPeriod(chartParams),
    placeholderData: keepPreviousData,
  })
  const topParams = { ...range, limit: 10 }
  const topProducts = useQuery({
    queryKey: reportKeys.topProducts(topParams),
    queryFn: () => reportsApi.topProducts(topParams),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageHeader title="Dashboard" description="Indicadores de vendas (vendas canceladas não entram nos totais)." />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <Field label="De" htmlFor="d-from" className="w-40">
          <Input id="d-from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="Até" htmlFor="d-to" className="w-40">
          <Input id="d-to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <Field label="Agrupar por" htmlFor="d-group" className="w-36">
          <Select id="d-group" value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)}>
            <option value="day">Dia</option>
            <option value="month">Mês</option>
          </Select>
        </Field>
      </div>

      {financial.isPending ? (
        <LoadingState />
      ) : financial.isError ? (
        <ErrorState error={financial.error} onRetry={() => void financial.refetch()} />
      ) : (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Faturamento" icon={DollarSign} value={formatCurrency(financial.data.revenue)} />
          <StatCard label="Custo" icon={Wallet} value={formatCurrency(financial.data.totalCost)} />
          <StatCard label="Lucro bruto" icon={TrendingUp} value={formatCurrency(financial.data.grossProfit)} />
          <StatCard label="Margem" icon={Percent} value={formatPercent(financial.data.marginPercent)} />
          <StatCard label="Ticket médio" icon={Receipt} value={formatCurrency(financial.data.averageTicket)} />
          <StatCard
            label="Vendas"
            icon={ShoppingBag}
            value={formatNumber(financial.data.salesCount)}
            hint={`${formatNumber(financial.data.itemsSold)} itens vendidos`}
          />
          <StatCard label="Canceladas" icon={Ban} value={formatNumber(financial.data.cancelledCount)} />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Vendas por período" description={groupBy === 'day' ? 'Por dia' : 'Por mês'} />
          <CardBody>
            <QueryState
              query={byPeriod}
              isEmpty={(data) => data.length === 0}
              empty={<EmptyState title="Sem dados no período." />}
            >
              {(data) => <SalesChart data={data} />}
            </QueryState>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Produtos mais vendidos" />
          <QueryState
            query={topProducts}
            isEmpty={(data) => data.length === 0}
            empty={<EmptyState title="Nenhuma venda no período." />}
          >
            {(data) => {
              const maxRevenue = Math.max(...data.map((p) => p.revenue), 1)
              return (
                <Table>
                  <THead>
                    <tr>
                      <Th>Produto</Th>
                      <Th className="text-right">Qtd</Th>
                      <Th className="text-right">Receita</Th>
                    </tr>
                  </THead>
                  <TBody>
                    {data.map((p) => (
                      <Tr key={p.productId}>
                        <Td>
                          <p className="font-medium text-slate-900">{p.productName}</p>
                          {/* Barra proporcional à receita */}
                          <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                            <div
                              className="h-1.5 rounded-full bg-chart-1"
                              style={{ width: `${(p.revenue / maxRevenue) * 100}%` }}
                            />
                          </div>
                        </Td>
                        <Td className="text-right tabular-nums">{formatNumber(p.quantitySold)}</Td>
                        <Td className="text-right whitespace-nowrap tabular-nums">{formatCurrency(p.revenue)}</Td>
                      </Tr>
                    ))}
                  </TBody>
                </Table>
              )
            }}
          </QueryState>
        </Card>
      </div>
    </>
  )
}
