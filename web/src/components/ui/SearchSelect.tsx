import { useQuery, type QueryKey } from '@tanstack/react-query'
import { Search, X } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { useDebounce } from '@/lib/useDebounce'
import { cn } from '@/lib/cn'
import { Spinner } from './states'

type SearchSelectProps<T> = {
  value: T | null
  onChange: (value: T | null) => void
  /** Chave do TanStack Query para uma busca. */
  queryKey: (search: string) => QueryKey
  /** Busca as opções no servidor. */
  fetchOptions: (search: string) => Promise<T[]>
  getKey: (item: T) => number | string
  getLabel: (item: T) => string
  renderOption?: (item: T) => ReactNode
  isOptionDisabled?: (item: T) => boolean
  placeholder?: string
  id?: string
  invalid?: boolean
  /** Conteúdo extra no fim da lista (ex.: atalho "cadastrar novo"). */
  footer?: ReactNode
}

/**
 * Campo de busca com lista suspensa de resultados vindos da API
 * (combobox simples). Com um item selecionado, mostra o item e um botão para limpar.
 */
export function SearchSelect<T>({
  value,
  onChange,
  queryKey,
  fetchOptions,
  getKey,
  getLabel,
  renderOption,
  isOptionDisabled,
  placeholder = 'Buscar...',
  id,
  invalid,
  footer,
}: SearchSelectProps<T>) {
  const listId = useId()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const search = useDebounce(text.trim(), 300)

  const query = useQuery({
    queryKey: queryKey(search),
    queryFn: () => fetchOptions(search),
    enabled: open,
  })

  if (value) {
    return (
      <div
        className={cn(
          'flex h-10 items-center justify-between gap-2 rounded-lg border bg-slate-50 px-3 text-sm',
          invalid ? 'border-red-400' : 'border-slate-300',
        )}
      >
        <span className="truncate font-medium text-slate-800">{getLabel(value)}</span>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
          aria-label="Limpar seleção"
        >
          <X className="size-4" />
        </button>
      </div>
    )
  }

  const select = (item: T) => {
    onChange(item)
    setText('')
    setOpen(false)
  }

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        value={text}
        placeholder={placeholder}
        onChange={(e) => {
          setText(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        // Pequeno atraso para permitir o clique numa opção antes de fechar.
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        className={cn(
          'block h-10 w-full rounded-lg border bg-white pr-3 pl-9 text-sm shadow-sm placeholder:text-slate-400',
          'focus:border-brand-500 focus:ring-2 focus:ring-brand-200 focus:outline-none',
          invalid ? 'border-red-400' : 'border-slate-300',
        )}
      />
      {open && (
        <div
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {query.isPending ? (
            <div className="flex items-center gap-2 px-3 py-2 text-sm text-slate-500">
              <Spinner className="size-4" /> Buscando...
            </div>
          ) : query.isError ? (
            <p className="px-3 py-2 text-sm text-red-600">Erro ao buscar.</p>
          ) : query.data.length === 0 ? (
            <p className="px-3 py-2 text-sm text-slate-500">Nenhum resultado.</p>
          ) : (
            query.data.map((item) => {
              const disabled = isOptionDisabled?.(item) ?? false
              return (
                <button
                  key={getKey(item)}
                  type="button"
                  role="option"
                  aria-selected={false}
                  disabled={disabled}
                  // onMouseDown evita que o blur do input feche a lista antes do clique.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => select(item)}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {renderOption ? renderOption(item) : getLabel(item)}
                </button>
              )
            })
          )}
          {footer && <div className="border-t border-slate-100 px-1 pt-1">{footer}</div>}
        </div>
      )}
    </div>
  )
}
