import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import {
  auditKeys,
  productKeys,
  reportKeys,
  stockApi,
  stockKeys,
  type Product,
  type StockMovementType,
} from '@/api'
import { MovementTypeBadge, StockBadge } from '@/components/domain/badges'
import { ProductPicker } from '@/components/domain/pickers'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Field, Input, Select } from '@/components/ui/form'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { errorMessage } from '@/lib/form-errors'
import { formatDateTime, formatNumber } from '@/lib/format'

const PAGE_SIZE = 20

export function StockPage() {
  return (
    <>
      <PageHeader title="Estoque" description="Reposição de produtos e histórico de movimentações." />
      <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <ReplenishForm />
        <MovementsList />
      </div>
    </>
  )
}

function ReplenishForm() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [product, setProduct] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const qty = Number(quantity)
  const productError = submitted && !product ? 'Selecione um produto.' : undefined
  const quantityError =
    submitted && !(Number.isInteger(qty) && qty > 0) ? 'Informe uma quantidade inteira maior que zero.' : undefined

  const mutation = useMutation({
    mutationFn: stockApi.replenish,
    onSuccess: (movement) => {
      for (const key of [stockKeys.all, productKeys.all, reportKeys.all, auditKeys.all]) {
        void queryClient.invalidateQueries({ queryKey: key })
      }
      toast.success(`Estoque de ${movement.productName} atualizado para ${formatNumber(movement.stockAfter)} un.`)
      setProduct(null)
      setQuantity('')
      setReason('')
      setSubmitted(false)
    },
  })

  return (
    <Card className="xl:self-start">
      <CardHeader title="Repor estoque" />
      <CardBody>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            setSubmitted(true)
            if (!product || !(Number.isInteger(qty) && qty > 0)) return
            mutation.mutate({ productId: product.id, quantity: qty, reason: reason.trim() || null })
          }}
        >
          {mutation.isError && <Alert tone="error">{errorMessage(mutation.error)}</Alert>}
          <Field label="Produto" htmlFor="r-product" required error={productError}>
            <ProductPicker id="r-product" value={product} onChange={setProduct} invalid={!!productError} />
          </Field>
          {product && (
            <p className="-mt-2 flex items-center gap-2 text-xs text-slate-500">
              Estoque atual: <StockBadge quantity={product.stockQuantity} />
            </p>
          )}
          <Field label="Quantidade" htmlFor="r-qty" required error={quantityError}>
            <Input
              id="r-qty"
              type="number"
              min={1}
              step={1}
              value={quantity}
              invalid={!!quantityError}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </Field>
          <Field label="Motivo" htmlFor="r-reason" hint="Opcional. Ex.: compra do fornecedor, ajuste de inventário.">
            <Input id="r-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <Button type="submit" className="w-full" loading={mutation.isPending}>
            Registrar entrada
          </Button>
        </form>
      </CardBody>
    </Card>
  )
}

function MovementsList() {
  const [product, setProduct] = useState<Product | null>(null)
  const [type, setType] = useState<StockMovementType | ''>('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)

  const filters = {
    productId: product?.id,
    type: type || undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    pageSize: PAGE_SIZE,
  }
  const query = useQuery({
    queryKey: stockKeys.movements(filters),
    queryFn: () => stockApi.movements(filters),
    placeholderData: keepPreviousData,
  })

  return (
    <Card>
      <CardHeader title="Movimentações" />
      <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Produto" htmlFor="m-product">
          <ProductPicker
            id="m-product"
            value={product}
            onChange={(p) => {
              setProduct(p)
              setPage(1)
            }}
          />
        </Field>
        <Field label="Tipo" htmlFor="m-type">
          <Select
            id="m-type"
            value={type}
            onChange={(e) => {
              setType(e.target.value as StockMovementType | '')
              setPage(1)
            }}
          >
            <option value="">Todos</option>
            <option value="Entry">Entrada</option>
            <option value="Exit">Saída</option>
          </Select>
        </Field>
        <Field label="De" htmlFor="m-from">
          <Input
            id="m-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value)
              setPage(1)
            }}
          />
        </Field>
        <Field label="Até" htmlFor="m-to">
          <Input
            id="m-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value)
              setPage(1)
            }}
          />
        </Field>
      </div>

      <QueryState
        query={query}
        isEmpty={(data) => data.items.length === 0}
        empty={<EmptyState title="Nenhuma movimentação encontrada." />}
      >
        {(data) => (
          <>
            <Table>
              <THead>
                <tr>
                  <Th>Data</Th>
                  <Th>Produto</Th>
                  <Th>Tipo</Th>
                  <Th className="text-right">Qtd</Th>
                  <Th className="text-right">Saldo</Th>
                  <Th>Motivo</Th>
                  <Th>Usuário</Th>
                </tr>
              </THead>
              <TBody>
                {data.items.map((m) => (
                  <Tr key={m.id}>
                    <Td className="whitespace-nowrap">{formatDateTime(m.createdAt)}</Td>
                    <Td className="font-medium text-slate-900">{m.productName}</Td>
                    <Td>
                      <MovementTypeBadge type={m.type} />
                    </Td>
                    <Td className={`text-right tabular-nums ${m.type === 'Entry' ? 'text-emerald-700' : 'text-slate-700'}`}>
                      {m.type === 'Entry' ? '+' : '−'}
                      {formatNumber(m.quantity)}
                    </Td>
                    <Td className="text-right tabular-nums">{formatNumber(m.stockAfter)}</Td>
                    <Td>
                      {m.reason}
                      {m.saleId && (
                        <>
                          {' '}
                          <Link to={`/sales/${m.saleId}`} className="text-brand-700 hover:underline">
                            (venda #{m.saleId})
                          </Link>
                        </>
                      )}
                    </Td>
                    <Td>{m.userName ?? '—'}</Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
            <Pagination data={data} onPageChange={setPage} loading={query.isPlaceholderData} />
          </>
        )}
      </QueryState>
    </Card>
  )
}
