// Cliente HTTP fino sobre fetch: injeta o token, serializa JSON e converte
// respostas de erro (ProblemDetails) em ApiError.

const BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

/** Formato de erro padrão do ASP.NET Core (RFC 7807). */
export type ProblemDetails = {
  type?: string
  title?: string
  status?: number
  detail?: string
  errors?: Record<string, string[]>
}

export class ApiError extends Error {
  readonly status: number
  readonly problem: ProblemDetails

  constructor(status: number, problem: ProblemDetails) {
    super(problemMessage(status, problem))
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }

  /** Erros de validação por campo (`errors` do ProblemDetails). */
  get fieldErrors(): Record<string, string[]> {
    return this.problem.errors ?? {}
  }
}

function problemMessage(status: number, problem: ProblemDetails): string {
  if (problem.detail) return problem.detail
  const fieldMessages = Object.values(problem.errors ?? {}).flat()
  if (fieldMessages.length > 0) return fieldMessages.join(' ')
  switch (status) {
    case 401:
      return 'Sua sessão expirou. Faça login novamente.'
    case 403:
      return 'Você não tem permissão para esta ação.'
    case 404:
      return 'Registro não encontrado.'
    case 409:
      return problem.title ?? 'Conflito ao salvar os dados.'
    default:
      return problem.title ?? `Erro inesperado (HTTP ${status}).`
  }
}

// O AuthProvider registra aqui como obter o token e o que fazer em 401.
// Assim o cliente não depende de React.
type AuthHooks = { getToken: () => string | null; onUnauthorized: () => void }
let authHooks: AuthHooks = { getToken: () => null, onUnauthorized: () => {} }

export function configureAuth(hooks: AuthHooks) {
  authHooks = hooks
}

type QueryValue = string | number | boolean | null | undefined
export type Query = Record<string, QueryValue>

/** Monta a query string ignorando valores vazios. */
export function toQueryString(query?: Query): string {
  if (!query) return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue
    params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: Query
  body?: unknown
  /** Não dispara logout automático em 401 (ex.: tela de login). */
  skipAuthRedirect?: boolean
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, skipAuthRedirect = false } = options

  const headers = new Headers({ Accept: 'application/json' })
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  const token = authHooks.getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}${toQueryString(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, { detail: 'Não foi possível conectar à API. Verifique se ela está em execução.' })
  }

  if (response.status === 401 && !skipAuthRedirect) {
    authHooks.onUnauthorized()
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readProblem(response))
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

async function readProblem(response: Response): Promise<ProblemDetails> {
  try {
    const text = await response.text()
    return text ? (JSON.parse(text) as ProblemDetails) : {}
  } catch {
    return {}
  }
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>(path, { query }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),
}
