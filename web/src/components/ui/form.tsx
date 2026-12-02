import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

const controlBase =
  'block w-full rounded-lg border bg-white px-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 ' +
  'focus:border-brand-500 focus:ring-2 focus:ring-brand-200 focus:outline-none ' +
  'disabled:cursor-not-allowed disabled:bg-slate-100'

const controlBorder = (invalid?: boolean) => (invalid ? 'border-red-400' : 'border-slate-300')

type ControlProps = { invalid?: boolean }

export function Input({ invalid, className, ...props }: ComponentProps<'input'> & ControlProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(controlBase, 'h-10', controlBorder(invalid), className)}
      {...props}
    />
  )
}

export function Select({ invalid, className, children, ...props }: ComponentProps<'select'> & ControlProps) {
  return (
    <select
      aria-invalid={invalid || undefined}
      className={cn(controlBase, 'h-10 pr-8', controlBorder(invalid), className)}
      {...props}
    >
      {children}
    </select>
  )
}

export function Textarea({ invalid, className, ...props }: ComponentProps<'textarea'> & ControlProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(controlBase, 'min-h-20 py-2', controlBorder(invalid), className)}
      {...props}
    />
  )
}

type FieldProps = {
  label: string
  htmlFor?: string
  error?: string
  hint?: string
  required?: boolean
  className?: string
  children: ReactNode
}

/** Rótulo + controle + mensagem de erro/dica. */
export function Field({ label, htmlFor, error, hint, required, className, children }: FieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-slate-500">{hint}</p>
      )}
    </div>
  )
}
