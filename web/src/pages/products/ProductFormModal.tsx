import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { productKeys, productsApi, reportKeys, stockKeys, type Product } from '@/api'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { useCategories } from '@/hooks/useCategories'
import { applyApiErrors } from '@/lib/form-errors'
import { formatCurrency } from '@/lib/format'
import { integer, money, optionalId, optionalText, parseDecimal, requiredText } from '@/lib/schemas'

const schema = z.object({
  name: requiredText('Informe o nome.'),
  description: optionalText(),
  categoryId: optionalId(),
  costPrice: money(),
  salePrice: money(),
  // Só usado no cadastro (estoque não muda pelo PUT).
  initialStock: integer(0, 'Não pode ser negativo.'),
})

type FormInput = z.input<typeof schema>
type FormOutput = z.output<typeof schema>
const FIELDS = ['name', 'description', 'categoryId', 'costPrice', 'salePrice', 'initialStock'] as const

type ProductFormModalProps = { open: boolean; product: Product | null; onClose: () => void }

export function ProductFormModal({ open, product, onClose }: ProductFormModalProps) {
  return open ? <ProductForm key={product?.id ?? 'new'} product={product} onClose={onClose} /> : null
}

/** Valor numérico como texto pt-BR para preencher o input ("12,5"). */
const toInputNumber = (n: number) => String(n).replace('.', ',')

function ProductForm({ product, onClose }: Omit<ProductFormModalProps, 'open'>) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const categories = useCategories()
  const [formError, setFormError] = useState<string | null>(null)
  const isEdit = !!product

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: product?.name ?? '',
      description: product?.description ?? '',
      categoryId: product?.categoryId ? String(product.categoryId) : '',
      costPrice: product ? toInputNumber(product.costPrice) : '',
      salePrice: product ? toInputNumber(product.salePrice) : '',
      initialStock: '0',
    },
  })

  // Prévia do lucro unitário enquanto o usuário digita.
  const [cost, sale] = useWatch({ control, name: ['costPrice', 'salePrice'] })
  const previewProfit = parseDecimal(sale) - parseDecimal(cost)

  const mutation = useMutation({
    mutationFn: ({ initialStock, ...input }: FormOutput) =>
      product ? productsApi.update(product.id, input) : productsApi.create({ ...input, initialStock }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: productKeys.all })
      void queryClient.invalidateQueries({ queryKey: reportKeys.all })
      void queryClient.invalidateQueries({ queryKey: stockKeys.all })
      toast.success(isEdit ? 'Produto atualizado.' : 'Produto cadastrado.')
      onClose()
    },
    onError: (error) => setFormError(applyApiErrors(error, setError, FIELDS)),
  })

  return (
    <Modal
      open
      title={isEdit ? 'Editar produto' : 'Novo produto'}
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="product-form" loading={mutation.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <form
        id="product-form"
        noValidate
        onSubmit={handleSubmit((values) => {
          setFormError(null)
          mutation.mutate(values)
        })}
        className="space-y-4"
      >
        {formError && <Alert tone="error">{formError}</Alert>}

        <Field label="Nome" htmlFor="p-name" required error={errors.name?.message}>
          <Input id="p-name" autoFocus invalid={!!errors.name} {...register('name')} />
        </Field>

        <Field label="Descrição" htmlFor="p-desc" error={errors.description?.message}>
          <Textarea id="p-desc" rows={2} invalid={!!errors.description} {...register('description')} />
        </Field>

        <Field label="Categoria" htmlFor="p-cat" error={errors.categoryId?.message}>
          <Select id="p-cat" invalid={!!errors.categoryId} {...register('categoryId')}>
            <option value="">Sem categoria</option>
            {categories.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Preço de custo (R$)" htmlFor="p-cost" required error={errors.costPrice?.message}>
            <Input id="p-cost" inputMode="decimal" placeholder="0,00" invalid={!!errors.costPrice} {...register('costPrice')} />
          </Field>
          <Field label="Preço de venda (R$)" htmlFor="p-sale" required error={errors.salePrice?.message}>
            <Input id="p-sale" inputMode="decimal" placeholder="0,00" invalid={!!errors.salePrice} {...register('salePrice')} />
          </Field>
          {!isEdit && (
            <Field label="Estoque inicial" htmlFor="p-stock" error={errors.initialStock?.message}>
              <Input
                id="p-stock"
                type="number"
                min={0}
                step={1}
                invalid={!!errors.initialStock}
                {...register('initialStock')}
              />
            </Field>
          )}
        </div>

        <p className="text-sm text-slate-600">
          Lucro unitário:{' '}
          <strong className={previewProfit < 0 ? 'text-red-600' : 'text-emerald-700'}>
            {Number.isFinite(previewProfit) ? formatCurrency(previewProfit) : '—'}
          </strong>
        </p>

        {isEdit && (
          <Alert tone="info">O estoque não é alterado aqui — use a tela de Estoque para reposição.</Alert>
        )}
      </form>
    </Modal>
  )
}
