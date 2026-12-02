import { zodResolver } from '@hookform/resolvers/zod'
import { TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation } from 'react-router'
import { z } from 'zod'
import { ApiError } from '@/api'
import { homePathFor } from '@/auth/session'
import { useAuth } from '@/auth/useAuth'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/form'

const schema = z.object({
  email: z.email('Informe um e-mail válido.'),
  password: z.string().min(1, 'Informe a senha.'),
})

type LoginForm = z.infer<typeof schema>

const DEV_USERS = [
  { role: 'Admin', email: 'admin@salesflow.local', password: 'Admin@123' },
  { role: 'Vendedor', email: 'vendedor@salesflow.local', password: 'Vendedor@123' },
]

export function LoginPage() {
  const { login, user } = useAuth()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })

  // Logado (ou acabou de logar): volta para a rota de origem ou para a página inicial do perfil.
  if (user) {
    const from = (location.state as { from?: string } | null)?.from
    // Seller não acessa o Dashboard ("/"), então ignora esse "from".
    const target = from && !(from === '/' && user.role !== 'Admin') ? from : homePathFor(user.role)
    return <Navigate to={target} replace />
  }

  const onSubmit = async (values: LoginForm) => {
    setError(null)
    try {
      // Ao concluir, o AuthProvider atualiza `user` e o redirecionamento acima acontece.
      await login(values)
    } catch (e) {
      setError(
        e instanceof ApiError && (e.status === 401 || e.status === 400)
          ? 'E-mail ou senha inválidos.'
          : e instanceof Error
            ? e.message
            : 'Erro ao entrar.',
      )
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-slate-100 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-brand-600 text-white shadow-lg">
            <TrendingUp className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold text-slate-900">SalesFlow</h1>
          <p className="mt-1 text-sm text-slate-500">Vendas e estoque da sua loja</p>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          {error && <Alert tone="error">{error}</Alert>}

          <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="username" autoFocus invalid={!!errors.email} {...register('email')} />
          </Field>

          <Field label="Senha" htmlFor="password" error={errors.password?.message}>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              invalid={!!errors.password}
              {...register('password')}
            />
          </Field>

          <Button type="submit" className="w-full" loading={isSubmitting}>
            Entrar
          </Button>
        </form>

        {import.meta.env.DEV && (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white/60 p-4 text-xs text-slate-600">
            <p className="mb-2 font-medium text-slate-700">Usuários de desenvolvimento</p>
            <ul className="space-y-1">
              {DEV_USERS.map((u) => (
                <li key={u.email}>
                  <button
                    type="button"
                    className="text-left hover:text-brand-700 hover:underline"
                    onClick={() => {
                      setValue('email', u.email)
                      setValue('password', u.password)
                    }}
                  >
                    <strong>{u.role}:</strong> {u.email} / {u.password}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
