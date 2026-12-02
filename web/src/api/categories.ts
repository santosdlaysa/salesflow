import { api } from './client'
import type { Category } from './types'

export type CategoryInput = { name: string; description?: string | null }

export const categoriesApi = {
  list: () => api.get<Category[]>('/api/categories'),
  get: (id: number) => api.get<Category>(`/api/categories/${id}`),
  create: (input: CategoryInput) => api.post<Category>('/api/categories', input),
  update: (id: number, input: CategoryInput) => api.put<Category>(`/api/categories/${id}`, input),
  remove: (id: number) => api.delete(`/api/categories/${id}`),
}

export const categoryKeys = {
  all: ['categories'] as const,
}
