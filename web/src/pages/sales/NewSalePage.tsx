import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Minus, Plus, Search, ShoppingCart, Trash2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import {
  ApiError,
  auditKeys,
  customerKeys,
  productKeys,
  productsApi,
  reportKeys,
  saleKeys,
  salesApi,
  stockKeys,
  type Customer,
  type Product,
  type Sale,
} from '@/api'
import { StockBadge } from '@/components/domain/badges'
import { CustomerFormModal } from '@/components/domain/CustomerFormModal'
import { CustomerPicker } from '@/components/domain/pickers'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardBody, CardHeader } from '@/components/ui/Card'
import { Input } from '@/components/ui/form'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState, QueryState } from '@/components/ui/states'
import { errorMessage } from '@/lib/form-errors'
import { formatCurrency, formatNumber } from '@/lib/format'
import { useDebounce } from '@/lib/useDebounce'
import { SaleReceiptModal } from './SaleReceiptModal'

type CartItem = { product: Product; quantity: number }

const SEARCH_PAGE_SIZE = 12

export function NewSalePage() {
  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search.trim())
  const [cart, setCart] = useState<CartItem[]>([])
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [customerModalOpen, setCustomerModalOpen] = useState(false)
  const [completedSale, setCompletedSale] = useState<Sale | null>(null)

  const filters = { search: debouncedSearch, page: 1, pageSize: SEARCH_PAGE_SIZE }
  const products = useQuery({
    queryKey: productKeys.list(filters),
    queryFn: () => productsApi.list(filters),
    placeholderData: keepPreviousData,
  })

  // --- Carrinho -------------------------------------------------------------

  const quantityInCart = (productId: number) => cart.find((i) => i.product.id === productId)?.quantity ?? 0

  const addToCart = (product: Product) => {
    setCart((current) => {
      const existing = current.find((i) => i.product.id === product.id)
      if (!existing) return [...current, { product, quantity: 1 }]
      return current.map((i) =>
        i.product.id === product.id
          ? // Atualiza o snapshot do produto (estoque pode ter mudado) e respeita o limite.
            { product, quantity: Math.min(i.quantity + 1, product.stockQuantity) }
          : i,
      )
    })
  }

  const setQuantity = (productId: number, quantity: number) => {
    setCart((current) =>
      current.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.max(1, Math.min(Math.trunc(quantity) || 1, i.product.stockQuantity)) }
          : i,
      ),
    )
  }

  const removeFromCart = (productId: number) => setCart((current) => current.filter((i) => i.product.id !== productId))

  const total = cart.reduce((sum, i) => sum + i.product.salePrice * i.quantity, 0)
  const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0)

  // --- Finalização ----------------------------------------------------------

  const checkout = useMutation({
    mutationFn: () =>
      salesApi.create({
        customerId: customer?.id ?? null,
        items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      }),
    onSuccess: (sale) => {
      // Uma venda muda estoque, listas de vendas, relatórios, histórico do cliente e auditoria.
      for (const key of [productKeys.all, saleKeys.all, reportKeys.all, customerKeys.all, stockKeys.all, auditKeys.all]) {
        void queryClient.invalidateQueries({ queryKey: key })
      }
      setCompletedSale(sale)
      setCart([])
      setCustomer(null)
    },
    onError: (error) => {
      // Estoque insuficiente / alterado: recarrega os produtos para mostrar o estoque atual.
      if (error instanceof ApiError && (error.status === 400 || error.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: productKeys.all })
      }
    },
  })

  return (
    <>
      <PageHeader title="Nova venda" description="Adicione produtos ao carrinho e finalize a venda." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Busca de produtos */}
        <Card>
          <div className="border-b border-slate-200 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar produto pelo nome"
                className="pl-9"
                aria-label="Buscar produtos"
                autoFocus
              />
            </div>
          </div>
          <QueryState
            query={products}
            isEmpty={(data) => data.items.length === 0}
            empty={<EmptyState title="Nenhum produto encontrado." />}
          >
            {(data) => (
              <ul className="divide-y divide-slate-100">
                {data.items.map((p) => {
                  const inCart = quantityInCart(p.id)
                  const available = p.stockQuantity - inCart
                  return (
                    <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-900">{p.name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-semibold text-slate-700">{formatCurrency(p.salePrice)}</span>
                          <StockBadge quantity={p.stockQuantity} />
                          {inCart > 0 && <span className="text-xs text-brand-700">{inCart} no carrinho</span>}
                        </div>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => addToCart(p)}
                        disabled={available <= 0}
                        aria-label={`Adicionar ${p.name}`}
                      >
                        <Plus className="size-4" /> <span className="hidden sm:inline">Adicionar</span>
                      </Button>
                    </li>
                  )
                })}
                {data.totalItems > data.items.length && (
                  <li className="px-4 py-3 text-center text-xs text-slate-500">
                    Mostrando {data.items.length} de {data.totalItems}. Refine a busca para encontrar outros produtos.
                  </li>
                )}
              </ul>
            )}
          </QueryState>
        </Card>

        {/* Carrinho */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardHeader title="Carrinho" description={itemCount > 0 ? `${formatNumber(itemCount)} item(ns)` : undefined} />
            <CardBody className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">Cliente (opcional)</span>
                  <button
                    type="button"
                    onClick={() => setCustomerModalOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                  >
                    <UserPlus className="size-3.5" /> Cadastrar
                  </button>
                </div>
                <CustomerPicker value={customer} onChange={setCustomer} />
              </div>

              {cart.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-slate-500">
                  <ShoppingCart className="size-8 text-slate-300" aria-hidden />
                  Carrinho vazio. Adicione produtos ao lado.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {cart.map(({ product, quantity }) => (
                    <li key={product.id} className="py-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">{product.name}</p>
                          <p className="text-xs text-slate-500">
                            {formatCurrency(product.salePrice)} · disponível: {formatNumber(product.stockQuantity)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Remover ${product.name}`}
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setQuantity(product.id, quantity - 1)}
                            disabled={quantity <= 1}
                            aria-label="Diminuir quantidade"
                          >
                            <Minus className="size-3.5" />
                          </Button>
                          <Input
                            type="number"
                            min={1}
                            max={product.stockQuantity}
                            value={quantity}
                            onChange={(e) => setQuantity(product.id, Number(e.target.value))}
                            className="h-8 w-16 text-center"
                            aria-label={`Quantidade de ${product.name}`}
                          />
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setQuantity(product.id, quantity + 1)}
                            disabled={quantity >= product.stockQuantity}
                            aria-label="Aumentar quantidade"
                          >
                            <Plus className="size-3.5" />
                          </Button>
                        </div>
                        <span className="text-sm font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(product.salePrice * quantity)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-baseline justify-between border-t border-slate-200 pt-4">
                <span className="text-sm text-slate-600">Total</span>
                <span className="text-2xl font-semibold text-slate-900 tabular-nums">{formatCurrency(total)}</span>
              </div>

              {checkout.isError && <Alert tone="error">{errorMessage(checkout.error)}</Alert>}

              <Button
                className="w-full"
                disabled={cart.length === 0}
                loading={checkout.isPending}
                onClick={() => checkout.mutate()}
              >
                Finalizar venda
              </Button>
              {cart.length > 0 && (
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setCart([])
                    checkout.reset()
                  }}
                >
                  Limpar carrinho
                </Button>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <CustomerFormModal open={customerModalOpen} onClose={() => setCustomerModalOpen(false)} onSaved={setCustomer} />
      <SaleReceiptModal sale={completedSale} onClose={() => setCompletedSale(null)} />
    </>
  )
}
