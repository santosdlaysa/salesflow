import { api } from './client'
import type { AuditLog, DateRange, PagedResult, PageParams } from './types'

export type AuditFilters = PageParams & DateRange & { entity?: string; userId?: number }

export const auditApi = {
  list: (filters: AuditFilters = {}) => api.get<PagedResult<AuditLog>>('/api/audit', filters),
}

export const auditKeys = {
  all: ['audit'] as const,
  list: (filters: AuditFilters) => [...auditKeys.all, 'list', filters] as const,
}
