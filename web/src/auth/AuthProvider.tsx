import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { authApi, type LoginInput, type Role } from '@/api'
import { configureAuth } from '@/api/client'
import { AuthContext, type AuthContextValue } from './auth-context'
import { clearSession, loadSession, saveSession, type Session } from './session'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(loadSession)

  // O cliente HTTP lê o token por esta ref (sempre atualizada, sem re-render).
  const sessionRef = useRef(session)
  useEffect(() => {
    sessionRef.current = session
  }, [session])

  const logout = useCallback(() => {
    clearSession()
    sessionRef.current = null
    setSession(null)
    queryClient.clear()
  }, [queryClient])

  // Conecta o cliente HTTP à sessão: token no header e logout em 401.
  // useLayoutEffect (e não useEffect): os efeitos dos filhos rodam antes dos do pai,
  // então com useEffect as primeiras consultas de uma página aberta direto pela URL
  // (ou após F5) sairiam sem token, receberiam 401 e deslogariam o usuário.
  useLayoutEffect(() => {
    configureAuth({
      getToken: () => sessionRef.current?.token ?? null,
      onUnauthorized: () => {
        if (sessionRef.current) logout()
      },
    })
  }, [logout])

  // Logout automático quando o token expira (expiresAt).
  useEffect(() => {
    if (!session) return
    const msLeft = new Date(session.expiresAt).getTime() - Date.now()
    // setTimeout aceita no máximo ~24,8 dias; acima disso não agendamos.
    if (msLeft > 2_147_483_647) return
    const id = setTimeout(logout, Math.max(msLeft, 0))
    return () => clearTimeout(id)
  }, [session, logout])

  const login = useCallback(
    async (input: LoginInput) => {
      const response = await authApi.login(input)
      const newSession = saveSession(response)
      sessionRef.current = newSession
      queryClient.clear()
      setSession(newSession)
      return newSession.user
    },
    [queryClient],
  )

  const value = useMemo<AuthContextValue>(() => {
    const user = session?.user ?? null
    return {
      user,
      isAuthenticated: user !== null,
      isAdmin: user?.role === 'Admin',
      hasRole: (...roles: Role[]) => user !== null && roles.includes(user.role),
      login,
      logout,
    }
  }, [session, login, logout])

  return <AuthContext value={value}>{children}</AuthContext>
}
