import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { auditApi, auditKeys, userKeys, usersApi } from '@/api'
import { Badge, type BadgeTone } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Field, Input, Select } from '@/components/ui/form'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { formatDateTime } from '@/lib/format'

const PAGE_SIZE = 25

const ENTITY_LABELS: Record<string, string> = {
  Product: 'Produto',
  Category: 'Categoria',
  Customer: 'Cliente',
  Sale: 'Venda',
  Stock: 'Estoque',
  User: 'Usuário',
}

const ACTION_LABELS: Record<string, { label: string; tone: BadgeTone }> = {
  Create: { label: 'Criação', tone: 'green' },
  Update: { label: 'Alteração', tone: 'blue' },
  Delete: { label: 'Exclusão', tone: 'red' },
  Cancel: { label: 'Cancelamento', tone: 'amber' },
  Replenish: { label: 'Reposição', tone: 'violet' },
  Login: { label: 'Login', tone: 'gray' },
}

export function AuditPage() {
  const [entity, setEntity] = useState('')
  const [userId, setUserId] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)

  const users = useQuery({ queryKey: userKeys.all, queryFn: usersApi.list })

  const filters = {
    entity: entity || undefined,
    userId: userId ? Number(userId) : undefined,
    from: from || undefined,
    to: to || undefined,
    page,
    pageSize: PAGE_SIZE,
  }
  const query = useQuery({
    queryKey: auditKeys.list(filters),
    queryFn: () => auditApi.list(filters),
    placeholderData: keepPreviousData,
  })

  /** Atualiza um filtro e volta para a página 1. */
  const onFilter = (setter: (v: string) => void) => (e: { target: { value: string } }) => {
    setter(e.target.value)
    setPage(1)
  }

  return (
    <>
      <PageHeader title="Auditoria" description="Registro de quem fez o quê no sistema." />
      <Card>
        <div className="grid gap-3 border-b border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Entidade" htmlFor="a-entity">
            <Select id="a-entity" value={entity} onChange={onFilter(setEntity)}>
              <option value="">Todas</option>
              {Object.entries(ENTITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Usuário" htmlFor="a-user">
            <Select id="a-user" value={userId} onChange={onFilter(setUserId)}>
              <option value="">Todos</option>
              {users.data?.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="De" htmlFor="a-from">
            <Input id="a-from" type="date" value={from} onChange={onFilter(setFrom)} />
          </Field>
          <Field label="Até" htmlFor="a-to">
            <Input id="a-to" type="date" value={to} onChange={onFilter(setTo)} />
          </Field>
        </div>

        <QueryState
          query={query}
          isEmpty={(data) => data.items.length === 0}
          empty={<EmptyState title="Nenhum registro de auditoria encontrado." />}
        >
          {(data) => (
            <>
              <Table>
                <THead>
                  <tr>
                    <Th>Data</Th>
                    <Th>Usuário</Th>
                    <Th>Ação</Th>
                    <Th>Entidade</Th>
                    <Th>Detalhes</Th>
                  </tr>
                </THead>
                <TBody>
                  {data.items.map((log) => {
                    const action = ACTION_LABELS[log.action] ?? { label: log.action, tone: 'gray' as const }
                    return (
                      <Tr key={log.id}>
                        <Td className="whitespace-nowrap">{formatDateTime(log.createdAt)}</Td>
                        <Td>{log.userName ?? <span className="text-slate-400">Sistema</span>}</Td>
                        <Td>
                          <Badge tone={action.tone}>{action.label}</Badge>
                        </Td>
                        <Td className="whitespace-nowrap">
                          {ENTITY_LABELS[log.entity] ?? log.entity}
                          {log.entityId !== null && <span className="text-slate-400"> #{log.entityId}</span>}
                        </Td>
                        <Td className="min-w-64 text-slate-600">{log.details ?? '—'}</Td>
                      </Tr>
                    )
                  })}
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
