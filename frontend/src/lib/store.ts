import { SCENARIOS, type ScenarioKey } from '@/data/scenarios'
import { buildSeed, STORE_VERSION } from '@/data/seed'
import { addMessage, agentForPhone, extractIndicator, getAgent, nextAgentId, playStep, type SharedFound } from '@/lib/engine'
import { PERSONAS, phoneKey, validatePhone } from '@/lib/domain'
import type { Agent, PersonaId, ScriptStep, Store } from '@/types'

/**
 * Client-side stand-in for the Scamilton backend. It owns persistence (browser
 * localStorage) and notifies subscribers after every change. Swap the functions
 * in `lib/api.ts` for HTTP calls to connect the real service.
 */

const KEY = 'scamilton.agents'

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Store
      if (parsed.version === STORE_VERSION) {
        // A reload while spawning leaves agents whose timers are gone.
        for (const a of parsed.agents) {
          if (a.status === 'queued' || a.status === 'contacting') {
            a.status = 'failed'
            a.failureReason = 'Spawning was interrupted. Retry to start the agent again.'
          }
        }
        return parsed
      }
    }
  } catch {
    /* fall through to seed */
  }
  return buildSeed()
}

let state: Store = load()
const listeners = new Set<() => void>()

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage unavailable: keep in memory */
  }
}

function commit<T>(fn: (draft: Store) => T): T {
  const draft = structuredClone(state)
  const result = fn(draft)
  state = draft
  persist()
  listeners.forEach((l) => l())
  return result
}

export const getState = () => state

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEY && e.newValue) {
      state = JSON.parse(e.newValue) as Store
      listeners.forEach((l) => l())
    }
  })
}

/* ---------- shared-indicator notices ---------- */

export interface SharedNotice {
  indicatorId: string
  agentIds: string[]
}
const noticeListeners = new Set<(n: SharedNotice) => void>()
export function onSharedFound(cb: (n: SharedNotice) => void) {
  noticeListeners.add(cb)
  return () => {
    noticeListeners.delete(cb)
  }
}
function announce(found: SharedFound[]) {
  for (const f of found) {
    queueMicrotask(() => noticeListeners.forEach((cb) => cb({ indicatorId: f.indicator.id, agentIds: f.agentIds })))
  }
}

/* ---------- spawning ---------- */

export interface SpawnInput {
  phone: string
  persona: PersonaId | 'auto'
  note: string
  spawnedFrom?: string | null
}

const SCENARIO_ORDER: ScenarioKey[] = ['investment', 'bank_impersonation', 'parcel']

/** Give a spawned demo agent its own identifiers so it never links to seeded data by accident. */
function personalise(steps: ScriptStep[], key: string): ScriptStep[] {
  const tail = key.slice(-4).padStart(4, '0')
  const swap = (t: string) =>
    t
      .replace(/DEMO-ACCOUNT-\d+/g, `DEMO-ACCOUNT-${tail}`)
      .replace(/\+60 1\d-5550 0\d{3}/g, `+60 19-5550 ${tail}`)
      .replace(/([a-z-]+)-example\.test/g, `$1-${tail}.example.test`)
  return steps.map((st) => ({
    ...st,
    scammer: swap(st.scammer),
    reveals: st.reveals?.map((r) => ({ ...r, value: swap(r.value) })),
  }))
}

export function spawnAgent(input: SpawnInput): Agent {
  const err = validatePhone(input.phone)
  if (err) throw new Error(err)
  const agent = commit((s) => {
    const key = phoneKey(input.phone)
    const existing = agentForPhone(s, key)
    if (existing) throw new Error(`${existing.id} is already assigned to this number.`)

    const at = new Date().toISOString()
    const id = nextAgentId(s)
    // Each persona fits one scripted scenario. "Choose for me" picks one from the number.
    const scenarioKey =
      input.persona === 'auto'
        ? SCENARIO_ORDER[[...key].reduce((n, d) => n + Number(d), 0) % SCENARIO_ORDER.length]
        : (SCENARIO_ORDER.find((k) => SCENARIOS[k].personaId === input.persona) ?? 'parcel')
    const sc = SCENARIOS[scenarioKey]
    const personaId = sc.personaId
    const a: Agent = {
      id,
      phone: input.phone.trim(),
      phoneKey: key,
      status: 'queued',
      scamType: 'unclassified',
      persona: PERSONAS[personaId],
      botHandle: `sn_bait_${id.slice(-3)}`,
      note: input.note.trim() || null,
      spawnedFrom: input.spawnedFrom ?? null,
      failureReason: null,
      synthetic: true,
      createdAt: at,
      updatedAt: at,
    }
    s.agents.push(a)
    s.scripts[id] = personalise(structuredClone(sc.steps), key)
    extractIndicator(s, id, 'phone', a.phone, null, at, true)
    addMessage(s, id, 'system', `Agent queued for ${a.phone}`, at)
    return a
  })
  scheduleStart(agent.id)
  return agent
}

function scheduleStart(id: string) {
  setTimeout(
    () =>
      commit((s) => {
        const a = s.agents.find((x) => x.id === id)
        if (!a || a.status !== 'queued') return
        a.status = 'contacting'
        addMessage(s, id, 'system', `Bot @${a.botHandle} is opening a Telegram chat`, new Date().toISOString())
      }),
    700,
  )
  setTimeout(
    () =>
      commit((s) => {
        const a = s.agents.find((x) => x.id === id)
        if (!a || a.status !== 'contacting') return
        const at = new Date().toISOString()
        a.status = 'engaging'
        const scenario = SCENARIO_ORDER.map((k) => SCENARIOS[k]).find((sc) => sc.personaId === a.persona.id) ?? SCENARIOS.parcel
        addMessage(s, id, 'agent', scenario.opening, at)
      }),
    2000,
  )
}

export function retryAgent(id: string) {
  commit((s) => {
    const a = getAgent(s, id)
    a.status = 'queued'
    a.failureReason = null
    addMessage(s, id, 'system', 'Retrying', new Date().toISOString())
  })
  scheduleStart(id)
}

/* ---------- control ---------- */

export function pauseAgent(id: string) {
  commit((s) => {
    const a = getAgent(s, id)
    if (a.status !== 'engaging') throw new Error('Only a running agent can be paused.')
    a.status = 'paused'
    addMessage(s, id, 'system', 'Agent paused by analyst', new Date().toISOString())
  })
}

export function resumeAgent(id: string) {
  commit((s) => {
    const a = getAgent(s, id)
    if (a.status !== 'paused') throw new Error('Only a paused agent can resume.')
    a.status = 'engaging'
    addMessage(s, id, 'system', 'Agent resumed by analyst', new Date().toISOString())
  })
}

export function stopAgent(id: string) {
  commit((s) => {
    const a = getAgent(s, id)
    a.status = 'stopped'
    addMessage(s, id, 'system', 'Agent stopped by analyst', new Date().toISOString())
  })
}

/** Demo only: play the next scripted scammer reply. */
export function simulateNextReply(id: string): { finished: boolean } {
  return commit((s) => {
    const a = getAgent(s, id)
    if (a.status !== 'engaging') throw new Error('The agent is not running.')
    const step = s.scripts[id]?.[0]
    if (!step) throw new Error('The scripted scammer has no further replies.')
    s.scripts[id] = s.scripts[id].slice(1)
    const at = new Date().toISOString()
    if (a.scamType === 'unclassified') {
      const scenario = Object.values(SCENARIOS).find((sc) => sc.personaId === a.persona.id)
      if (scenario) a.scamType = scenario.scamType
    }
    const found = playStep(s, id, step, at)
    announce(found)
    const finished = s.scripts[id].length === 0
    if (finished) {
      a.status = 'completed'
      addMessage(s, id, 'system', 'Scammer stopped replying. Agent finished.', new Date(Date.now() + 1).toISOString())
    }
    return { finished }
  })
}

export function resetDemo() {
  state = buildSeed()
  persist()
  listeners.forEach((l) => l())
}
