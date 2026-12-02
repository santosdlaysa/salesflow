import { useEffect, useState } from 'react'

/** Devolve `value` só depois de `delay` ms sem mudanças — útil para campos de busca. */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])

  return debounced
}
