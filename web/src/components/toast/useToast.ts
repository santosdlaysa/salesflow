import { useContext } from 'react'
import { ToastContext } from './toast-context'

/** Mensagens rápidas de feedback: `toast.success('Produto salvo.')`. */
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast precisa estar dentro de <ToastProvider>.')
  return ctx
}
