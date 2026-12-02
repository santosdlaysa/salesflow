import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Ban } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import {
  auditKeys,
  customerKeys,
  productKeys,
  reportKeys,
  saleKeys,
  salesApi,
  stockKeys,
  type Sale,
} from '@/api'
import { useAuth } from '@/auth/useAuth'
import { SaleStatusBadge } from '@/components/domain/badges'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Field, Textarea } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { errorMessage } from '@/lib/form-errors'
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/format'

export function SaleDetailPage() {
  const id = Number(useParams().id)
  const { isAdmin } = useAuth()
  const [cancelOpen, setCancelOpen] = useState(false)
  const query = useQuery({ queryKey: saleKeys.detail(id), queryFn: () => salesApi.get(id) })

  return (
    <>
      <Link to="/sales" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Vendas
      </Link>

      <QueryState query={query}>
        {(sale) => (
          <>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">Venda #{sale.id}</h1>
                  <SaleStatusBadge status={sale.status} />
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDateTime(sale.createdAt)} · vendedor: {sale.sellerName}
                </p>
              </div>
              {isAdmin && sale.status === 'Completed' && (
                <Button variant="danger" onClick={() => setCancelOpen(true)}>
                  <Ban className="size-4" /> Cancelar venda
                </Button>
              )}
            </div>

            {sale.status === 'Cancelled' && (
              <Alert tone="warning" className="mb-6">
                Cancelada em {formatDateTime(sale.cancelledAt)}
                {sale.cancelReason && (
                  <>
                    {' '}
                    — motivo: <strong>{sale.cancelReason}</strong>
                  </>
                )}
                . O estoque dos itens foi devolvido.
              </Alert>
            )}

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              <Card>
                <CardHeader title="Itens" />
                <Table>
                  <THead>
                    <tr>
                      <Th>Produto</Th>
                      <Th className="text-right">Qtd</Th>
                      <Th className="text-right">Preço unit.</Th>
                      {isAdmin && <Th className="text-right">Custo unit.</Th>}
                      <Th className="text-right">Subtotal</Th>
                      {isAdmin && <Th className="text-right">Lucro</Th>}
                    </tr>
                  </THead>
                  <TBody>
                    {sale.items.map((item) => (
                      <Tr key={item.productId}>
                        <Td className="font-medium text-slate-900">{item.productName}</Td>
                        <Td className="text-right tabular-nums">{formatNumber(item.quantity)}</Td>
                        <Td className="text-right tabular-nums">{formatCurrency(item.unitPrice)}</Td>
                        {isAdmin && <Td className="text-right tabular-nums">{formatCurrency(item.unitCost)}</Td>}
                        <Td className="text-right tabular-nums">{formatCurrency(item.subtotal)}</Td>
                        {isAdmin && <Td className="text-right text-emerald-700 tabular-nums">{formatCurrency(item.profit)}</Td>}
                      </Tr>
                    ))}
                  </TBody>
                </Table>
              </Card>

              <Card className="lg:self-start">
                <CardHeader title="Resumo" />
                <CardBody>
                  <dl className="space-y-2 text-sm">
                    <SummaryRow label="Cliente">
                      {sale.customerId ? (
                        <Link to={`/customers/${sale.customerId}`} className="text-brand-700 hover:underline">
                          {sale.customerName}
                        </Link>
                      ) : (
                        'Não informado'
                      )}
                    </SummaryRow>
                    <SummaryRow label="Itens">{formatNumber(sale.items.reduce((s, i) => s + i.quantity, 0))}</SummaryRow>
                    {isAdmin && <SummaryRow label="Custo total">{formatCurrency(sale.totalCost)}</SummaryRow>}
                    {isAdmin && <SummaryRow label="Lucro bruto">{formatCurrency(sale.grossProfit)}</SummaryRow>}
                    <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
                      <dt className="font-medium text-slate-700">Total</dt>
                      <dd className="text-xl font-semibold tabular-nums">{formatCurrency(sale.totalAmount)}</dd>
                    </div>
                  </dl>
                </CardBody>
              </Card>
            </div>

            {cancelOpen && <CancelSaleModal sale={sale} onClose={() => setCancelOpen(false)} />}
          </>
        )}
      </QueryState>
    </>
  )
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right text-slate-900 tabular-nums">{children}</dd>
    </div>
  )
}

function CancelSaleModal({ sale, onClose }: { sale: Sale; onClose: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [touched, setTouched] = useState(false)
  const reasonError = touched && reason.trim() === '' ? 'Informe o motivo do cancelamento.' : undefined

  const mutation = useMutation({
    mutationFn: () => salesApi.cancel(sale.id, reason.trim()),
    onSuccess: (updated) => {
      queryClient.setQueryData(saleKeys.detail(sale.id), updated)
      // Cancelamento devolve estoque e sai dos relatórios.
      for (const key of [saleKeys.all, productKeys.all, reportKeys.all, customerKeys.all, stockKeys.all, auditKeys.all]) {
        void queryClient.invalidateQueries({ queryKey: key })
      }
      toast.success(`Venda #${sale.id} cancelada.`)
      onClose()
    },
  })

  const submit = () => {
    setTouched(true)
    if (reason.trim() === '') return
    mutation.mutate()
  }

  return (
    <Modal
      open
      title={`Cancelar venda #${sale.id}`}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
            Voltar
          </Button>
          <Button variant="danger" onClick={submit} loading={mutation.isPending}>
            Confirmar cancelamento
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          A venda de <strong>{formatCurrency(sale.totalAmount)}</strong> será cancelada e o estoque dos itens será devolvido.
          Esta ação não pode ser desfeita.
        </p>
        {mutation.isError && <Alert tone="error">{errorMessage(mutation.error)}</Alert>}
        <Field label="Motivo" htmlFor="cancel-reason" required error={reasonError}>
          <Textarea
            id="cancel-reason"
            autoFocus
            rows={3}
            value={reason}
            invalid={!!reasonError}
            onChange={(e) => setReason(e.target.value)}
            onBlur={() => setTouched(true)}
          />
        </Field>
      </div>
    </Modal>
  )
}
