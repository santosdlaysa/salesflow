import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Tone = 'info' | 'success' | 'warning' | 'error'

const tones: Record<Tone, { box: string; Icon: typeof Info }> = {
  info: { box: 'bg-sky-50 text-sky-800 border-sky-200', Icon: Info },
  success: { box: 'bg-emerald-50 text-emerald-800 border-emerald-200', Icon: CheckCircle2 },
  warning: { box: 'bg-amber-50 text-amber-800 border-amber-200', Icon: AlertTriangle },
  error: { box: 'bg-red-50 text-red-800 border-red-200', Icon: XCircle },
}

export function Alert({ tone = 'info', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  const { box, Icon } = tones[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-2 rounded-lg border px-3 py-2 text-sm', box, className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
