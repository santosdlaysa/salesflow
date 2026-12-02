import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { saleKeys, salesApi, type Customer, type SaleStatus } from '@/api'
import { SaleStatusBadge } from '@/components/domain/badges'
import { CustomerPicker } from '@/components/domain/pickers'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, Input, Select } from '@/components/ui/form'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/format'

const PAGE_SIZE = 20

export function SalesPage() {
  const navigate = useNavigate()
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [status, setStatus] = useState<SaleStatus | ''>('')
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [page, setPage] = useState(1)

  const filters = {
    from: from || undefined,
    to: to || undefined,
    status: status || undefined,
    customerId: customer?.id,
    page,
    pageSize: PAGE_SIZE,
  }
  const query = useQuery({
    queryKey: saleKeys.list(filters),
    queryFn: () => salesApi.list(filters),
    placeholderData: keepPreviousData,
  })

  /** Muda um filtro e volta para a página 1. */
  const withReset =
    <T,>(setter: (v: T) => void) =>
    (value: T) => {
      setter(value)
      setPage(1)
    }

  const hasFilters = from || to || status || customer

  return (
    <>
      <PageHeader
        title="Vendas"
        description="Histórico de vendas, mais recentes primeiro."
        actions={
          <Button onClick={() => navigate('/sales/new')}>
            <Plus className="size-4" /> Nova venda
          </Button>
        }
      />

      <Card>
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-[150px_150px_170px_minmax(0,1fr)_auto] lg:items-end">
          <Field label="De" htmlFor="s-from">
            <Input id="s-from" type="date" value={from} max={to || undefined} onChange={(e) => withReset(setFrom)(e.target.value)} />
          </Field>
          <Field label="Até" htmlFor="s-to">
            <Input id="s-to" type="date" value={to} min={from || undefined} onChange={(e) => withReset(setTo)(e.target.value)} />
          </Field>
          <Field label="Status" htmlFor="s-status">
            <Select
              id="s-status"
              value={status}
              onChange={(e) => withReset(setStatus)(e.target.value as SaleStatus | '')}
            >
              <option value="">Todos</option>
              <option value="Completed">Concluídas</option>
              <option value="Cancelled">Canceladas</option>
            </Select>
          </Field>
          <Field label="Cliente" htmlFor="s-customer">
            <CustomerPicker id="s-customer" value={customer} onChange={withReset(setCustomer)} />
          </Field>
          <Button
            variant="ghost"
            disabled={!hasFilters}
            onClick={() => {
              setFrom('')
              setTo('')
              setStatus('')
              setCustomer(null)
              setPage(1)
            }}
          >
            Limpar
          </Button>
        </div>

        <QueryState
          query={query}
          isEmpty={(data) => data.items.length === 0}
          empty={<EmptyState title="Nenhuma venda encontrada." description={hasFilters ? 'Ajuste os filtros.' : undefined} />}
        >
          {(data) => (
            <>
              <Table>
                <THead>
                  <tr>
                    <Th>Venda</Th>
                    <Th>Data</Th>
                    <Th>Cliente</Th>
                    <Th>Vendedor</Th>
                    <Th>Itens</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Total</Th>
                  </tr>
                </THead>
                <TBody>
                  {data.items.map((s) => (
                    <Tr key={s.id}>
                      <Td>
                        <Link to={`/sales/${s.id}`} className="font-medium text-brand-700 hover:underline">
                          #{s.id}
                        </Link>
                      </Td>
                      <Td className="whitespace-nowrap">{formatDateTime(s.createdAt)}</Td>
                      <Td>{s.customerName ?? <span className="text-slate-400">Não informado</span>}</Td>
                      <Td>{s.sellerName}</Td>
                      <Td>{formatNumber(s.items.reduce((sum, i) => sum + i.quantity, 0))}</Td>
                      <Td>
                        <SaleStatusBadge status={s.status} />
                      </Td>
                      <Td
                        className={`text-right font-medium whitespace-nowrap ${s.status === 'Cancelled' ? 'text-slate-400 line-through' : ''}`}
                      >
                        {formatCurrency(s.totalAmount)}
                      </Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
              <Pagination data={data} onPageChange={setPage} loading={query.isPlaceholderData} />
            </>
          )}
        </QueryState>
      </Card>
    </>
  )
}
