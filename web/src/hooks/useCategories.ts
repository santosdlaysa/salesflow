import { useQuery } from '@tanstack/react-query'
import { categoriesApi, categoryKeys } from '@/api'

/** Lista de categorias (não paginada), compartilhada por filtros e formulários. */
export function useCategories() {
  return useQuery({ queryKey: categoryKeys.all, queryFn: categoriesApi.list, staleTime: 5 * 60_000 })
}
