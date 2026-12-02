import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { productKeys, productsApi, reportKeys, type Product } from '@/api'
import { useAuth } from '@/auth/useAuth'
import { StockBadge } from '@/components/domain/badges'
import { useToast } from '@/components/toast/useToast'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Input, Select } from '@/components/ui/form'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { useCategories } from '@/hooks/useCategories'
import { errorMessage } from '@/lib/form-errors'
import { formatCurrency } from '@/lib/format'
import { useDebounce } from '@/lib/useDebounce'
import { ProductFormModal } from './ProductFormModal'

const PAGE_SIZE = 20

export function ProductsPage() {
  const { isAdmin } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()
  const categories = useCategories()

  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebounce(search.trim())

  // Formulário: undefined = fechado, null = novo, Product = editando.
  const [editing, setEditing] = useState<Product | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<Product | null>(null)

  const filters = {
    search: debouncedSearch,
    categoryId: categoryId ? Number(categoryId) : undefined,
    page,
    pageSize: PAGE_SIZE,
  }
  const query = useQuery({
    queryKey: productKeys.list(filters),
    queryFn: () => productsApi.list(filters),
    placeholderData: keepPreviousData,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => productsApi.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.all })
      void queryClient.invalidateQueries({ queryKey: reportKeys.all })
      toast.success('Produto excluído.')
      setDeleting(null)
    },
  })

  return (
    <>
      <PageHeader
        title="Produtos"
        description={isAdmin ? 'Cadastro de produtos, preços e estoque.' : 'Consulta de produtos, preços e estoque.'}
        actions={
          isAdmin && (
            <Button onClick={() => setEditing(null)}>
              <Plus className="size-4" /> Novo produto
            </Button>
          )
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Buscar por nome"
              className="pl-9"
              aria-label="Buscar produtos"
            />
          </div>
          <Select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value)
              setPage(1)
            }}
            className="sm:w-56"
            aria-label="Filtrar por categoria"
          >
            <option value="">Todas as categorias</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>

        <QueryState
          query={query}
          isEmpty={(data) => data.items.length === 0}
          empty={<EmptyState title="Nenhum produto encontrado." description="Ajuste a busca ou os filtros." />}
        >
          {(data) => (
            <>
              <Table>
                <THead>
                  <tr>
                    <Th>Produto</Th>
                    <Th>Categoria</Th>
                    <Th className="text-right">Custo</Th>
                    <Th className="text-right">Preço</Th>
                    <Th className="text-right">Lucro unit.</Th>
                    <Th>Estoque</Th>
                    {isAdmin && <Th className="text-right">Ações</Th>}
                  </tr>
                </THead>
                <TBody>
                  {data.items.map((p) => (
                    <Tr key={p.id}>
                      <Td>
                        <p className="font-medium text-slate-900">{p.name}</p>
                        {p.description && <p className="max-w-xs truncate text-xs text-slate-500">{p.description}</p>}
                      </Td>
                      <Td>{p.categoryName ?? <span className="text-slate-400">Sem categoria</span>}</Td>
                      <Td className="text-right whitespace-nowrap">{formatCurrency(p.costPrice)}</Td>
                      <Td className="text-right font-medium whitespace-nowrap">{formatCurrency(p.salePrice)}</Td>
                      <Td
                        className={`text-right whitespace-nowrap ${p.unitProfit < 0 ? 'text-red-600' : 'text-emerald-700'}`}
                      >
                        {formatCurrency(p.unitProfit)}
                      </Td>
                      <Td>
                        <StockBadge quantity={p.stockQuantity} />
                      </Td>
                      {isAdmin && (
                        <Td className="text-right whitespace-nowrap">
                          <Button variant="ghost" size="sm" onClick={() => setEditing(p)} aria-label={`Editar ${p.name}`}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              deleteMutation.reset()
                              setDeleting(p)
                            }}
                            aria-label={`Excluir ${p.name}`}
                          >
                            <Trash2 className="size-4 text-red-600" />
                          </Button>
                        </Td>
                      )}
                    </Tr>
                  ))}
                </TBody>
              </Table>
              <Pagination data={data} onPageChange={setPage} loading={query.isPlaceholderData} />
            </>
          )}
        </QueryState>
      </Card>

      {isAdmin && (
        <ProductFormModal open={editing !== undefined} product={editing ?? null} onClose={() => setEditing(undefined)} />
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Excluir produto"
        message={
          <>
            Excluir <strong>{deleting?.name}</strong>? Ele deixará de aparecer nas listas e na venda, mas o histórico de
            vendas é mantido.
          </>
        }
        loading={deleteMutation.isPending}
        error={deleteMutation.isError ? errorMessage(deleteMutation.error) : null}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}
