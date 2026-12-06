import { createContext, useContext } from 'react'

export interface SpawnOptions {
  phone?: string
  spawnedFrom?: string
}
export const SpawnContext = createContext<((opts?: SpawnOptions) => void) | null>(null)

export function useSpawn() {
  const c = useContext(SpawnContext)
  if (!c) throw new Error('useSpawn must be used inside AppShell')
  return c
}
