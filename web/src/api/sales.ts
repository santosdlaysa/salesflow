import { api } from './client'
import type { DateRange, PagedResult, PageParams, Sale, SaleStatus } from './types'

export type SaleFilters = PageParams &
  DateRange & {
    status?: SaleStatus
    customerId?: number
  }

export type CreateSaleInput = {
  customerId?: number | null
  items: { productId: number; quantity: number }[]
}

export const salesApi = {
  list: (filters: SaleFilters = {}) => api.get<PagedResult<Sale>>('/api/sales', filters),
  get: (id: number) => api.get<Sale>(`/api/sales/${id}`),
  create: (input: CreateSaleInput) => api.post<Sale>('/api/sales', input),
  cancel: (id: number, reason: string) => api.post<Sale>(`/api/sales/${id}/cancel`, { reason }),
}

export const saleKeys = {
  all: ['sales'] as const,
  list: (filters: SaleFilters) => [...saleKeys.all, 'list', filters] as const,
  detail: (id: number) => [...saleKeys.all, 'detail', id] as const,
}
