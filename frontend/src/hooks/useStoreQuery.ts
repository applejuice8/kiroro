import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { read } from '@/lib/api'
import type { Store } from '@/types'

/** Read derived data from the (client-side) backend through TanStack Query. */
export function useStoreQuery<T>(key: unknown[], select: (s: Store) => T) {
  return useQuery({
    queryKey: ['store', ...key],
    queryFn: () => read(select),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}
