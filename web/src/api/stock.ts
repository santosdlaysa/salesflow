import { api } from './client'
import type { DateRange, PagedResult, PageParams, StockMovement, StockMovementType } from './types'

export type StockMovementFilters = PageParams &
  DateRange & {
    productId?: number
    type?: StockMovementType
  }

export type ReplenishInput = { productId: number; quantity: number; reason?: string | null }

export const stockApi = {
  replenish: (input: ReplenishInput) => api.post<StockMovement>('/api/stock/replenish', input),
  movements: (filters: StockMovementFilters = {}) =>
    api.get<PagedResult<StockMovement>>('/api/stock/movements', filters),
}

export const stockKeys = {
  all: ['stock'] as const,
  movements: (filters: StockMovementFilters) => [...stockKeys.all, 'movements', filters] as const,
}
