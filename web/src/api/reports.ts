import { api } from './client'
import type { DateRange, FinancialReport, GroupBy, SalesByPeriod, TopProduct } from './types'

export type SalesByPeriodParams = DateRange & { groupBy?: GroupBy }
export type TopProductsParams = DateRange & { limit?: number }

export const reportsApi = {
  financial: (range: DateRange = {}) => api.get<FinancialReport>('/api/reports/financial', range),
  salesByPeriod: (params: SalesByPeriodParams = {}) =>
    api.get<SalesByPeriod[]>('/api/reports/sales-by-period', params),
  topProducts: (params: TopProductsParams = {}) =>
    api.get<TopProduct[]>('/api/reports/top-products', params),
}

export const reportKeys = {
  all: ['reports'] as const,
  financial: (range: DateRange) => [...reportKeys.all, 'financial', range] as const,
  salesByPeriod: (params: SalesByPeriodParams) => [...reportKeys.all, 'sales-by-period', params] as const,
  topProducts: (params: TopProductsParams) => [...reportKeys.all, 'top-products', params] as const,
}
