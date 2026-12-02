import { api, request } from './client'
import type { LoginResponse, Role, User } from './types'

export type LoginInput = { email: string; password: string }
export type RegisterUserInput = { name: string; email: string; password: string; role: Role }

export const authApi = {
  // skipAuthRedirect: credencial inválida não deve disparar o logout global.
  login: (input: LoginInput) =>
    request<LoginResponse>('/api/auth/login', { method: 'POST', body: input, skipAuthRedirect: true }),
  me: () => api.get<User>('/api/auth/me'),
}

export const usersApi = {
  list: () => api.get<User[]>('/api/users'),
  register: (input: RegisterUserInput) => api.post<User>('/api/auth/register', input),
}

export const userKeys = {
  all: ['users'] as const,
}
