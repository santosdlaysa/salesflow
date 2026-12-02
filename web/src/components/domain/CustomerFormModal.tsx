import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { customerKeys, customersApi, type Customer } from '@/api'
import { useToast } from '@/components/toast/useToast'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/form'
import { Modal } from '@/components/ui/Modal'
import { applyApiErrors } from '@/lib/form-errors'
import { formatDocument, onlyDigits } from '@/lib/format'
import { optionalText, requiredText } from '@/lib/schemas'

const schema = z.object({
  name: requiredText('Informe o nome.'),
  document: z
    .string()
    .transform(onlyDigits)
    .refine((d) => d === '' || d.length === 11 || d.length === 14, 'CPF deve ter 11 dígitos e CNPJ, 14.')
    .transform((d) => (d === '' ? null : d)),
  email: z.union([z.literal(''), z.email('E-mail inválido.')]).transform((v) => (v === '' ? null : v)),
  phone: optionalText(),
})

type FormInput = z.input<typeof schema>
type FormOutput = z.output<typeof schema>
const FIELDS = ['name', 'document', 'email', 'phone'] as const

type CustomerFormModalProps = {
  open: boolean
  onClose: () => void
  /** Cliente a editar; sem ele, cadastra um novo. */
  customer?: Customer | null
  onSaved?: (customer: Customer) => void
}

/** Modal de cadastro/edição de cliente (usado em Clientes e na Nova venda). */
export function CustomerFormModal({ open, onClose, customer, onSaved }: CustomerFormModalProps) {
  // `key` recria o formulário a cada abertura, já com os valores certos.
  return open ? <CustomerForm key={customer?.id ?? 'new'} onClose={onClose} customer={customer} onSaved={onSaved} /> : null
}

function CustomerForm({ onClose, customer, onSaved }: Omit<CustomerFormModalProps, 'open'>) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [formError, setFormError] = useState<string | null>(null)
  const isEdit = !!customer

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: customer?.name ?? '',
      document: customer?.document ? formatDocument(customer.document) : '',
      email: customer?.email ?? '',
      phone: customer?.phone ?? '',
    },
  })

  const mutation = useMutation({
    mutationFn: (input: FormOutput) => (customer ? customersApi.update(customer.id, input) : customersApi.create(input)),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: customerKeys.all })
      toast.success(isEdit ? 'Cliente atualizado.' : 'Cliente cadastrado.')
      onSaved?.(saved)
      onClose()
    },
    onError: (error) => setFormError(applyApiErrors(error, setError, FIELDS)),
  })

  const onSubmit = (values: FormOutput) => {
    setFormError(null)
    mutation.mutate(values)
  }

  return (
    <Modal
      open
      title={isEdit ? 'Editar cliente' : 'Novo cliente'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="customer-form" loading={mutation.isPending}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}
        <Field label="Nome" htmlFor="c-name" required error={errors.name?.message}>
          <Input id="c-name" autoFocus invalid={!!errors.name} {...register('name')} />
        </Field>
        <Field label="CPF/CNPJ" htmlFor="c-doc" error={errors.document?.message} hint="Opcional. Apenas números ou com máscara.">
          <Input id="c-doc" inputMode="numeric" invalid={!!errors.document} {...register('document')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="E-mail" htmlFor="c-email" error={errors.email?.message}>
            <Input id="c-email" type="email" invalid={!!errors.email} {...register('email')} />
          </Field>
          <Field label="Telefone" htmlFor="c-phone" error={errors.phone?.message}>
            <Input id="c-phone" type="tel" invalid={!!errors.phone} {...register('phone')} />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
