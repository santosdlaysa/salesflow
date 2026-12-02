import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Pencil, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { customerKeys, customersApi, type Customer } from '@/api'
import { CustomerFormModal } from '@/components/domain/CustomerFormModal'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/form'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { formatDate, formatDocument } from '@/lib/format'
import { useDebounce } from '@/lib/useDebounce'

const PAGE_SIZE = 20

export function CustomersPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebounce(search.trim())
  const [editing, setEditing] = useState<Customer | null | undefined>(undefined)

  const filters = { search: debouncedSearch, page, pageSize: PAGE_SIZE }
  const query = useQuery({
    queryKey: customerKeys.list(filters),
    queryFn: () => customersApi.list(filters),
    placeholderData: keepPreviousData,
  })

  return (
    <>
      <PageHeader
        title="Clientes"
        description="Cadastro e histórico de compras dos clientes."
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus className="size-4" /> Novo cliente
          </Button>
        }
      />

      <Card>
        <div className="border-b border-slate-200 p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Buscar por nome, documento ou e-mail"
              className="pl-9"
              aria-label="Buscar clientes"
            />
          </div>
        </div>

        <QueryState
          query={query}
          isEmpty={(data) => data.items.length === 0}
          empty={<EmptyState title="Nenhum cliente encontrado." />}
        >
          {(data) => (
            <>
              <Table>
                <THead>
                  <tr>
                    <Th>Nome</Th>
                    <Th>CPF/CNPJ</Th>
                    <Th>E-mail</Th>
                    <Th>Telefone</Th>
                    <Th>Cadastro</Th>
                    <Th className="text-right">Ações</Th>
                  </tr>
                </THead>
                <TBody>
                  {data.items.map((c) => (
                    <Tr key={c.id}>
                      <Td>
                        <Link to={`/customers/${c.id}`} className="font-medium text-brand-700 hover:underline">
                          {c.name}
                        </Link>
                      </Td>
                      <Td className="whitespace-nowrap">{formatDocument(c.document)}</Td>
                      <Td>{c.email ?? '—'}</Td>
                      <Td className="whitespace-nowrap">{c.phone ?? '—'}</Td>
                      <Td className="whitespace-nowrap">{formatDate(c.createdAt)}</Td>
                      <Td className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => setEditing(c)} aria-label={`Editar ${c.name}`}>
                          <Pencil className="size-4" />
                        </Button>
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

      <CustomerFormModal open={editing !== undefined} customer={editing} onClose={() => setEditing(undefined)} />
    </>
  )
}
