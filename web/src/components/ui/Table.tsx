import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

// Primitivos de tabela com estilo padrão. A rolagem horizontal fica no wrapper,
// então tabelas largas funcionam no celular sem quebrar o layout.

export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full text-left text-sm', className)} {...props} />
    </div>
  )
}

export function THead(props: ComponentProps<'thead'>) {
  return <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500 uppercase" {...props} />
}

export function TBody(props: ComponentProps<'tbody'>) {
  return <tbody className="divide-y divide-slate-100" {...props} />
}

export function Tr({ className, ...props }: ComponentProps<'tr'>) {
  return <tr className={cn('hover:bg-slate-50/70', className)} {...props} />
}

export function Th({ className, ...props }: ComponentProps<'th'>) {
  return <th className={cn('px-4 py-2.5 font-medium tracking-wide whitespace-nowrap', className)} {...props} />
}

export function Td({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('px-4 py-3 align-middle text-slate-700', className)} {...props} />
}
