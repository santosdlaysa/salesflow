// Tipos espelhando o contrato da API (docs/API.md).
// Datas chegam como string ISO 8601 (UTC); dinheiro como number.

export type Role = 'Admin' | 'Seller'

export type PagedResult<T> = {
  items: T[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export type PageParams = { page?: number; pageSize?: number }

export type User = { id: number; name: string; email: string; role: Role }
export type LoginResponse = { token: string; expiresAt: string; user: User }

export type Category = {
  id: number
  name: string
  description: string | null
  productCount: number
}

export type Product = {
  id: number
  name: string
  description: string | null
  categoryId: number | null
  categoryName: string | null
  costPrice: number
  salePrice: number
  unitProfit: number
  stockQuantity: number
  createdAt: string
  updatedAt: string | null
}

export type Customer = {
  id: number
  name: string
  /** CPF/CNPJ, só dígitos */
  document: string | null
  email: string | null
  phone: string | null
  createdAt: string
  updatedAt: string | null
}

export type CustomerDetail = Customer & {
  /** vendas concluídas */
  purchaseCount: number
  totalSpent: number
  lastPurchaseAt: string | null
}

export type SaleStatus = 'Completed' | 'Cancelled'

export type SaleItem = {
  productId: number
  productName: string
  quantity: number
  unitPrice: number
  unitCost: number
  subtotal: number
  profit: number
}

export type Sale = {
  id: number
  createdAt: string
  status: SaleStatus
  sellerId: number
  sellerName: string
  customerId: number | null
  customerName: string | null
  totalAmount: number
  totalCost: number
  grossProfit: number
  cancelledAt: string | null
  cancelReason: string | null
  items: SaleItem[]
}

export type StockMovementType = 'Entry' | 'Exit'

export type StockMovement = {
  id: number
  productId: number
  productName: string
  type: StockMovementType
  quantity: number
  stockAfter: number
  reason: string
  saleId: number | null
  userId: number | null
  userName: string | null
  createdAt: string
}

export type TopProduct = {
  productId: number
  productName: string
  quantitySold: number
  revenue: number
}

export type FinancialReport = {
  from: string | null
  to: string | null
  salesCount: number
  itemsSold: number
  revenue: number
  totalCost: number
  grossProfit: number
  marginPercent: number
  averageTicket: number
  cancelledCount: number
  topProducts: TopProduct[]
}

export type GroupBy = 'day' | 'month'

export type SalesByPeriod = {
  /** "2026-12-02" (day) ou "2026-12" (month) */
  period: string
  salesCount: number
  revenue: number
  totalCost: number
  grossProfit: number
}

export type AuditLog = {
  id: number
  createdAt: string
  userId: number | null
  userName: string | null
  action: string
  entity: string
  entityId: number | null
  details: string | null
}

/** Intervalo de datas no formato yyyy-MM-dd (fuso America/Boa_Vista). */
export type DateRange = { from?: string; to?: string }
