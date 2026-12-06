import * as store from '@/lib/store'
import type { Store } from '@/types'

/**
 * The only module pages talk to. Async functions keep TanStack Query's loading,
 * caching and mutation behaviour identical to what a FastAPI backend will need.
 */

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export async function read<T>(select: (s: Store) => T): Promise<T> {
  await wait(120)
  return select(store.getState())
}

export async function spawnAgent(input: store.SpawnInput) {
  await wait(350)
  return store.spawnAgent(input)
}
export const pauseAgent = async (id: string) => store.pauseAgent(id)
export const resumeAgent = async (id: string) => store.resumeAgent(id)
export const stopAgent = async (id: string) => store.stopAgent(id)
export const retryAgent = async (id: string) => store.retryAgent(id)
export async function simulateNextReply(id: string) {
  await wait(500)
  return store.simulateNextReply(id)
}
export const resetDemo = async () => store.resetDemo()
