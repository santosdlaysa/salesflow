import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowLeft, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { customerKeys, customersApi } from '@/api'
import { SaleStatusBadge } from '@/components/domain/badges'
import { CustomerFormModal } from '@/components/domain/CustomerFormModal'
import { StatCard } from '@/components/domain/StatCard'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { formatCurrency, formatDateTime, formatDocument, formatNumber } from '@/lib/format'

const PAGE_SIZE = 10

export function CustomerDetailPage() {
  const id = Number(useParams().id)
  const [page, setPage] = useState(1)
  const [editOpen, setEditOpen] = useState(false)

  const customer = useQuery({ queryKey: customerKeys.detail(id), queryFn: () => customersApi.get(id) })
  const paging = { page, pageSize: PAGE_SIZE }
  const sales = useQuery({
    queryKey: customerKeys.sales(id, paging),
    queryFn: () => customersApi.sales(id, paging),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <Link to="/customers" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Clientes
      </Link>

      <QueryState query={customer}>
        {(c) => (
          <>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">{c.name}</h1>
                <p className="mt-1 text-sm text-slate-500">
                  {[c.document && formatDocument(c.document), c.email, c.phone].filter(Boolean).join(' · ') ||
                    'Sem dados de contato'}
                </p>
              </div>
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                <Pencil className="size-4" /> Editar
              </Button>
            </div>

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <StatCard label="Compras concluídas" value={formatNumber(c.purchaseCount)} />
              <StatCard label="Total gasto" value={formatCurrency(c.totalSpent)} />
              <StatCard label="Última compra" value={c.lastPurchaseAt ? formatDateTime(c.lastPurchaseAt) : '—'} />
            </div>

            <CustomerFormModal open={editOpen} customer={c} onClose={() => setEditOpen(false)} />
          </>
        )}
      </QueryState>

      <Card>
        <CardHeader title="Histórico de compras" />
        <QueryState
          query={sales}
          isEmpty={(data) => data.items.length === 0}
          empty={
            <CardBody>
              <EmptyState title="Nenhuma compra registrada para este cliente." />
            </CardBody>
          }
        >
          {(data) => (
            <>
              <Table>
                <THead>
                  <tr>
                    <Th>Venda</Th>
                    <Th>Data</Th>
                    <Th>Itens</Th>
                    <Th>Vendedor</Th>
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
                      <Td>{formatNumber(s.items.reduce((sum, i) => sum + i.quantity, 0))}</Td>
                      <Td>{s.sellerName}</Td>
                      <Td>
                        <SaleStatusBadge status={s.status} />
                      </Td>
                      <Td className="text-right font-medium whitespace-nowrap">{formatCurrency(s.totalAmount)}</Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
              <Pagination data={data} onPageChange={setPage} loading={sales.isPlaceholderData} />
            </>
          )}
        </QueryState>
      </Card>
    </>
  )
}
