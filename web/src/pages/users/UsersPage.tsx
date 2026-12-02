import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { userKeys, usersApi } from '@/api'
import { useAuth } from '@/auth/useAuth'
import { ROLE_LABELS } from '@/components/layout/navigation'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, Input, Select } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState, QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { applyApiErrors } from '@/lib/form-errors'
import { requiredText } from '@/lib/schemas'

export function UsersPage() {
  const { user: currentUser } = useAuth()
  const [createOpen, setCreateOpen] = useState(false)
  const query = useQuery({ queryKey: userKeys.all, queryFn: usersApi.list })

  return (
    <>
      <PageHeader
        title="Usuários"
        description="Pessoas com acesso ao sistema."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" /> Novo usuário
          </Button>
        }
      />
      <Card>
        <QueryState query={query} isEmpty={(data) => data.length === 0} empty={<EmptyState title="Nenhum usuário." />}>
          {(users) => (
            <Table>
              <THead>
                <tr>
                  <Th>Nome</Th>
                  <Th>E-mail</Th>
                  <Th>Perfil</Th>
                </tr>
              </THead>
              <TBody>
                {users.map((u) => (
                  <Tr key={u.id}>
                    <Td className="font-medium text-slate-900">
                      {u.name}
                      {u.id === currentUser?.id && <span className="ml-2 text-xs text-slate-400">(você)</span>}
                    </Td>
                    <Td>{u.email}</Td>
                    <Td>
                      <Badge tone={u.role === 'Admin' ? 'violet' : 'gray'}>{ROLE_LABELS[u.role]}</Badge>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
        </QueryState>
      </Card>

      {createOpen && <CreateUserModal onClose={() => setCreateOpen(false)} />}
    </>
  )
}

const schema = z.object({
  name: requiredText('Informe o nome.'),
  email: z.email('Informe um e-mail válido.'),
  password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.'),
  role: z.enum(['Admin', 'Seller']),
})
type FormValues = z.infer<typeof schema>
const FIELDS = ['name', 'email', 'password', 'role'] as const

function CreateUserModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', role: 'Seller' },
  })

  const mutation = useMutation({
    mutationFn: usersApi.register,
    onSuccess: (user) => {
      void queryClient.invalidateQueries({ queryKey: userKeys.all })
      toast.success(`Usuário ${user.name} cadastrado.`)
      onClose()
    },
    onError: (error) => setFormError(applyApiErrors(error, setError, FIELDS)),
  })

  return (
    <Modal
      open
      title="Novo usuário"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="user-form" loading={mutation.isPending}>
            Cadastrar
          </Button>
        </>
      }
    >
      <form
        id="user-form"
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit((values) => {
          setFormError(null)
          mutation.mutate(values)
        })}
      >
        {formError && <Alert tone="error">{formError}</Alert>}
        <Field label="Nome" htmlFor="u-name" required error={errors.name?.message}>
          <Input id="u-name" autoFocus invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field label="E-mail" htmlFor="u-email" required error={errors.email?.message}>
          <Input id="u-email" type="email" invalid={!!errors.email} {...register('email')} />
        </Field>
        <Field label="Senha" htmlFor="u-password" required error={errors.password?.message} hint="Mínimo de 8 caracteres.">
          <Input id="u-password" type="password" autoComplete="new-password" invalid={!!errors.password} {...register('password')} />
        </Field>
        <Field label="Perfil" htmlFor="u-role" required error={errors.role?.message}>
          <Select id="u-role" {...register('role')}>
            <option value="Seller">Vendedor</option>
            <option value="Admin">Administrador</option>
          </Select>
        </Field>
      </form>
    </Modal>
  )
}
