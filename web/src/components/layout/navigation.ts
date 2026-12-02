import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  Package,
  Receipt,
  ShoppingCart,
  Tags,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '@/api'

export type NavItem = { to: string; label: string; icon: LucideIcon; roles: Role[] }

const ADMIN: Role[] = ['Admin']
const ALL: Role[] = ['Admin', 'Seller']

/** Itens do menu lateral, filtrados pelo perfil do usuário logado. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ADMIN },
  { to: '/sales/new', label: 'Nova venda', icon: ShoppingCart, roles: ALL },
  { to: '/sales', label: 'Vendas', icon: Receipt, roles: ALL },
  { to: '/products', label: 'Produtos', icon: Package, roles: ALL },
  { to: '/categories', label: 'Categorias', icon: Tags, roles: ADMIN },
  { to: '/customers', label: 'Clientes', icon: UsersRound, roles: ALL },
  { to: '/stock', label: 'Estoque', icon: Boxes, roles: ADMIN },
  { to: '/audit', label: 'Auditoria', icon: ClipboardList, roles: ADMIN },
  { to: '/users', label: 'Usuários', icon: Users, roles: ADMIN },
]

/** Ativo na própria rota e em sub-rotas (/sales/42), exceto /sales/new que tem item próprio. */
export function isNavActive(to: string, pathname: string): boolean {
  if (to === '/') return pathname === '/'
  if (to === '/sales' && pathname === '/sales/new') return false
  return pathname === to || pathname.startsWith(`${to}/`)
}

export const ROLE_LABELS: Record<Role, string> = { Admin: 'Administrador', Seller: 'Vendedor' }
