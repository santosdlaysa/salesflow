import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ApiError, categoriesApi, categoryKeys, productKeys, type Category } from '@/api'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Field, Input, Textarea } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState, QueryState } from '@/components/ui/states'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/Table'
import { useCategories } from '@/hooks/useCategories'
import { applyApiErrors, errorMessage } from '@/lib/form-errors'
import { optionalText, requiredText } from '@/lib/schemas'

export function CategoriesPage() {
  const query = useCategories()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [editing, setEditing] = useState<Category | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<Category | null>(null)

  const deleteMutation = useMutation({
    mutationFn: (id: number) => categoriesApi.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      toast.success('Categoria excluída.')
      setDeleting(null)
    },
  })

  // 409 = categoria com produtos ativos: mensagem específica.
  const deleteError = deleteMutation.isError
    ? deleteMutation.error instanceof ApiError && deleteMutation.error.status === 409
      ? (deleteMutation.error.problem.detail ??
        'Esta categoria possui produtos ativos. Mova ou exclua os produtos antes de excluí-la.')
      : errorMessage(deleteMutation.error)
    : null

  return (
    <>
      <PageHeader
        title="Categorias"
        description="Organize os produtos por categoria."
        actions={
          <Button onClick={() => setEditing(null)}>
            <Plus className="size-4" /> Nova categoria
          </Button>
        }
      />

      <Card>
        <QueryState
          query={query}
          isEmpty={(data) => data.length === 0}
          empty={<EmptyState title="Nenhuma categoria cadastrada." />}
        >
          {(categories) => (
            <Table>
              <THead>
                <tr>
                  <Th>Nome</Th>
                  <Th>Descrição</Th>
                  <Th>Produtos</Th>
                  <Th className="text-right">Ações</Th>
                </tr>
              </THead>
              <TBody>
                {categories.map((c) => (
                  <Tr key={c.id}>
                    <Td className="font-medium text-slate-900">{c.name}</Td>
                    <Td className="text-slate-500">{c.description ?? '—'}</Td>
                    <Td>
                      <Badge>{c.productCount}</Badge>
                    </Td>
                    <Td className="text-right whitespace-nowrap">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(c)} aria-label={`Editar ${c.name}`}>
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          deleteMutation.reset()
                          setDeleting(c)
                        }}
                        aria-label={`Excluir ${c.name}`}
                      >
                        <Trash2 className="size-4 text-red-600" />
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          )}
        </QueryState>
      </Card>

      {editing !== undefined && (
        <CategoryFormModal key={editing?.id ?? 'new'} category={editing} onClose={() => setEditing(undefined)} />
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Excluir categoria"
        message={
          <>
            Excluir a categoria <strong>{deleting?.name}</strong>?
          </>
        }
        loading={deleteMutation.isPending}
        error={deleteError}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}

const schema = z.object({
  name: requiredText('Informe o nome.'),
  description: optionalText(),
})
type FormInput = z.input<typeof schema>
type FormOutput = z.output<typeof schema>

function CategoryFormModal({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { name: category?.name ?? '', description: category?.description ?? '' },
  })

  const mutation = useMutation({
    mutationFn: (input: FormOutput) =>
      category ? categoriesApi.update(category.id, input) : categoriesApi.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      // O nome da categoria aparece na lista de produtos.
      void queryClient.invalidateQueries({ queryKey: productKeys.all })
      toast.success(category ? 'Categoria atualizada.' : 'Categoria criada.')
      onClose()
    },
    onError: (error) => setFormError(applyApiErrors(error, setError, ['name', 'description'])),
  })

  return (
    <Modal
      open
      title={category ? 'Editar categoria' : 'Nova categoria'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="category-form" loading={mutation.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <form
        id="category-form"
        noValidate
        className="space-y-4"
        onSubmit={handleSubmit((values) => {
          setFormError(null)
          mutation.mutate(values)
        })}
      >
        {formError && <Alert tone="error">{formError}</Alert>}
        <Field label="Nome" htmlFor="cat-name" required error={errors.name?.message}>
          <Input id="cat-name" autoFocus invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field label="Descrição" htmlFor="cat-desc" error={errors.description?.message}>
          <Textarea id="cat-desc" rows={3} invalid={!!errors.description} {...register('description')} />
        </Field>
      </form>
    </Modal>
  )
}
