import { useSyncExternalStore } from 'react'
import { getState, subscribe } from '@/lib/store'

/** Direct, synchronous read of the store. */
export function useStoreSnapshot() {
  return useSyncExternalStore(subscribe, getState, getState)
}
