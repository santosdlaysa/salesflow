import type { LoginResponse, Role, User } from '@/api'

// Persistência da sessão no localStorage.

const STORAGE_KEY = 'salesflow.session'

export type Session = { token: string; expiresAt: string; user: User }

export function isExpired(session: Session): boolean {
  return new Date(session.expiresAt).getTime() <= Date.now()
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as Session
    if (!session.token || isExpired(session)) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return session
  } catch {
    return null
  }
}

export function saveSession(response: LoginResponse): Session {
  const session: Session = { token: response.token, expiresAt: response.expiresAt, user: response.user }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  return session
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY)
}

/** Página inicial depende do perfil: Admin → Dashboard, Seller → Nova venda. */
export function homePathFor(role: Role | undefined): string {
  return role === 'Admin' ? '/' : '/sales/new'
}
