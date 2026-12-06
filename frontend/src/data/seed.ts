import { SCENARIOS, type ScenarioKey } from '@/data/scenarios'
import { addMessage, extractIndicator, playStep } from '@/lib/engine'
import { PERSONAS, phoneKey } from '@/lib/domain'
import type { Agent, AgentStatus, Store } from '@/types'

export const STORE_VERSION = 2

interface SeedAgent {
  id: string
  phone: string
  scenario: ScenarioKey
  played: number
  status: AgentStatus
  startedMinAgo: number
  lastMinAgo: number
  bot: string
  note: string
}

const AGENTS: SeedAgent[] = [
  { id: 'AGT-001', phone: '+60 11-5550 0101', scenario: 'investment', played: 6, status: 'engaging', startedMinAgo: 150, lastMinAgo: 3, bot: 'sn_bait_001', note: 'Number from a reported investment message.' },
  { id: 'AGT-002', phone: '+60 12-5550 0202', scenario: 'bank_impersonation', played: 7, status: 'completed', startedMinAgo: 320, lastMinAgo: 190, bot: 'sn_bait_002', note: 'Missed-call report from a bank customer.' },
  { id: 'AGT-003', phone: '+60 13-5550 0303', scenario: 'parcel', played: 3, status: 'engaging', startedMinAgo: 45, lastMinAgo: 12, bot: 'sn_bait_003', note: 'Reported SMS about a held parcel.' },
  { id: 'AGT-004', phone: '+60 14-5550 0404', scenario: 'investment', played: 4, status: 'paused', startedMinAgo: 210, lastMinAgo: 70, bot: 'sn_bait_004', note: 'Victim report about a high-return investment offer.' },
  { id: 'AGT-005', phone: '+60 16-5550 0505', scenario: 'bank_impersonation', played: 5, status: 'engaging', startedMinAgo: 95, lastMinAgo: 8, bot: 'sn_bait_005', note: 'Reported call claiming to be from bank security.' },
  { id: 'AGT-006', phone: '+60 17-5550 0606', scenario: 'parcel', played: 6, status: 'completed', startedMinAgo: 480, lastMinAgo: 300, bot: 'sn_bait_006', note: 'Victim reported a parcel release-fee text.' },
]

export function buildSeed(now = Date.now()): Store {
  const s: Store = { version: STORE_VERSION, agents: [], messages: [], indicators: [], scripts: {} }
  const iso = (minAgo: number) => new Date(now - minAgo * 60_000).toISOString()

  for (const a of AGENTS) {
    const sc = SCENARIOS[a.scenario]
    const created = iso(a.startedMinAgo)
    const agent: Agent = {
      id: a.id,
      phone: a.phone,
      phoneKey: phoneKey(a.phone),
      status: a.status,
      scamType: sc.scamType,
      persona: PERSONAS[sc.personaId],
      botHandle: a.bot,
      note: a.note,
      spawnedFrom: null,
      failureReason: null,
      synthetic: true,
      createdAt: created,
      updatedAt: created,
    }
    s.agents.push(agent)
    extractIndicator(s, a.id, 'phone', a.phone, null, created, true)

    addMessage(s, a.id, 'system', `Bot @${a.bot} started a Telegram chat`, created)
    addMessage(s, a.id, 'agent', sc.opening, iso(a.startedMinAgo - 1))

    // Spread the played steps between the first message and the last activity.
    const span = a.startedMinAgo - a.lastMinAgo - 2
    sc.steps.slice(0, a.played).forEach((step, i) => {
      const minAgo = a.startedMinAgo - 2 - (span * (i + 1)) / a.played
      playStep(s, a.id, step, iso(minAgo))
    })
    s.scripts[a.id] = a.status === 'completed' ? [] : sc.steps.slice(a.played)
    agent.updatedAt = iso(a.lastMinAgo)
  }
  return s
}
