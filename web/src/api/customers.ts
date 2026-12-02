import { api } from './client'
import type { Customer, CustomerDetail, PagedResult, PageParams, Sale } from './types'

export type CustomerFilters = PageParams & { search?: string }

export type CustomerInput = {
  name: string
  document?: string | null
  email?: string | null
  phone?: string | null
}

export const customersApi = {
  list: (filters: CustomerFilters = {}) => api.get<PagedResult<Customer>>('/api/customers', filters),
  get: (id: number) => api.get<CustomerDetail>(`/api/customers/${id}`),
  sales: (id: number, paging: PageParams = {}) =>
    api.get<PagedResult<Sale>>(`/api/customers/${id}/sales`, paging),
  create: (input: CustomerInput) => api.post<Customer>('/api/customers', input),
  update: (id: number, input: CustomerInput) => api.put<Customer>(`/api/customers/${id}`, input),
  remove: (id: number) => api.delete(`/api/customers/${id}`),
}

export const customerKeys = {
  all: ['customers'] as const,
  list: (filters: CustomerFilters) => [...customerKeys.all, 'list', filters] as const,
  detail: (id: number) => [...customerKeys.all, 'detail', id] as const,
  sales: (id: number, paging: PageParams) => [...customerKeys.all, 'sales', id, paging] as const,
}
