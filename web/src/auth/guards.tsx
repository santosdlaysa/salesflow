import { Navigate, Outlet, useLocation } from 'react-router'
import type { Role } from '@/api'
import { ForbiddenPage } from '@/pages/ForbiddenPage'
import { useAuth } from './useAuth'

/** Exige usuário logado; senão redireciona para /login guardando a rota de origem. */
export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

/** Exige um dos perfis informados; senão mostra "acesso negado". */
export function RequireRole({ roles }: { roles: Role[] }) {
  const { hasRole } = useAuth()
  return hasRole(...roles) ? <Outlet /> : <ForbiddenPage />
}
