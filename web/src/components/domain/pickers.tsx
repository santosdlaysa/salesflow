import type { ReactNode } from 'react'
import {
  customerKeys,
  customersApi,
  productKeys,
  productsApi,
  type Customer,
  type Product,
} from '@/api'
import { SearchSelect } from '@/components/ui/SearchSelect'
import { formatCurrency, formatDocument } from '@/lib/format'
import { StockBadge } from './badges'

const PICKER_PAGE_SIZE = 10

type PickerProps<T> = {
  value: T | null
  onChange: (value: T | null) => void
  id?: string
  invalid?: boolean
  placeholder?: string
  footer?: ReactNode
}

export function CustomerPicker(props: PickerProps<Customer>) {
  return (
    <SearchSelect<Customer>
      placeholder="Buscar cliente por nome, documento ou e-mail"
      {...props}
      queryKey={(search) => customerKeys.list({ search, pageSize: PICKER_PAGE_SIZE })}
      fetchOptions={async (search) => (await customersApi.list({ search, pageSize: PICKER_PAGE_SIZE })).items}
      getKey={(c) => c.id}
      getLabel={(c) => c.name}
      renderOption={(c) => (
        <div>
          <p className="font-medium text-slate-800">{c.name}</p>
          <p className="text-xs text-slate-500">
            {[c.document && formatDocument(c.document), c.email, c.phone].filter(Boolean).join(' · ') || 'Sem contato'}
          </p>
        </div>
      )}
    />
  )
}

export function ProductPicker({
  disableOutOfStock = false,
  ...props
}: PickerProps<Product> & { disableOutOfStock?: boolean }) {
  return (
    <SearchSelect<Product>
      placeholder="Buscar produto pelo nome"
      {...props}
      queryKey={(search) => productKeys.list({ search, pageSize: PICKER_PAGE_SIZE })}
      fetchOptions={async (search) => (await productsApi.list({ search, pageSize: PICKER_PAGE_SIZE })).items}
      getKey={(p) => p.id}
      getLabel={(p) => p.name}
      isOptionDisabled={disableOutOfStock ? (p) => p.stockQuantity <= 0 : undefined}
      renderOption={(p) => (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-800">{p.name}</p>
            <p className="text-xs text-slate-500">{formatCurrency(p.salePrice)}</p>
          </div>
          <StockBadge quantity={p.stockQuantity} />
        </div>
      )}
    />
  )
}
