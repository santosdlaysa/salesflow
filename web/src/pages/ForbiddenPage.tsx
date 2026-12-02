import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router'

export function ForbiddenPage() {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <ShieldAlert className="size-12 text-slate-300" aria-hidden />
      <h1 className="mt-3 text-lg font-semibold text-slate-900">Acesso negado</h1>
      <p className="mt-1 text-sm text-slate-500">Seu perfil não tem permissão para acessar esta página.</p>
      <Link to="/" className="mt-4 text-sm font-medium text-brand-600 hover:underline">
        Voltar ao início
      </Link>
    </div>
  )
}
