import { api } from './client'
import type { PagedResult, PageParams, Product } from './types'

export type ProductFilters = PageParams & { search?: string; categoryId?: number }

export type ProductInput = {
  name: string
  description?: string | null
  categoryId?: number | null
  costPrice: number
  salePrice: number
}

export type CreateProductInput = ProductInput & { initialStock?: number }

export const productsApi = {
  list: (filters: ProductFilters = {}) => api.get<PagedResult<Product>>('/api/products', filters),
  get: (id: number) => api.get<Product>(`/api/products/${id}`),
  create: (input: CreateProductInput) => api.post<Product>('/api/products', input),
  update: (id: number, input: ProductInput) => api.put<Product>(`/api/products/${id}`, input),
  remove: (id: number) => api.delete(`/api/products/${id}`),
}

export const productKeys = {
  all: ['products'] as const,
  list: (filters: ProductFilters) => [...productKeys.all, 'list', filters] as const,
  detail: (id: number) => [...productKeys.all, 'detail', id] as const,
}

/** Estoque igual ou abaixo deste valor é sinalizado como baixo. */
export const LOW_STOCK_THRESHOLD = 5
