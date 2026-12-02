import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <p className="text-5xl font-bold text-slate-300">404</p>
      <h1 className="mt-3 text-lg font-semibold text-slate-900">Página não encontrada</h1>
      <p className="mt-1 text-sm text-slate-500">O endereço acessado não existe.</p>
      <Link to="/" className="mt-4 text-sm font-medium text-brand-600 hover:underline">
        Voltar ao início
      </Link>
    </div>
  )
}
