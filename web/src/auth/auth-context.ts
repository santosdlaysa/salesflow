import { createContext } from 'react'
import type { LoginInput, Role, User } from '@/api'

export type AuthContextValue = {
  user: User | null
  isAuthenticated: boolean
  isAdmin: boolean
  hasRole: (...roles: Role[]) => boolean
  login: (input: LoginInput) => Promise<User>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
