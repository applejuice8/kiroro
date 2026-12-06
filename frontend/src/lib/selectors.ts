import { DATA_LABEL, OBJECTIVES, maskValue, STAGES, STAGE_INDEX } from '@/lib/domain'
import type { Agent, DataRequestType, Indicator, Message, ScamType, StageId, Store } from '@/types'

export const displayValue = (i: Indicator) => maskValue(i.type, i.value)

/* ---------- per agent ---------- */

export interface AgentProgress {
  /** Stages the scammer has been seen to use. */
  reached: StageId[]
  /** Latest stage in the conversation, or null before the scammer replies. */
  current: StageId | null
  intelDone: number
  intelTotal: number
  messageCount: number
}

export function indicatorsForAgent(s: Store, agentId: string): Indicator[] {
  return s.indicators.filter((i) => i.sources.some((x) => x.agentId === agentId && !x.isTarget))
}

export function progressFor(s: Store, agent: Agent): AgentProgress {
  const msgs = s.messages.filter((m) => m.agentId === agent.id)
  const tagged = msgs.filter((m) => m.role === 'scammer' && m.stage)
  const inds = indicatorsForAgent(s, agent.id)
  const requested = tagged.some((m) => m.requests?.length)
  return {
    reached: [...new Set(tagged.map((m) => m.stage!))],
    current: tagged.length ? tagged[tagged.length - 1].stage! : null,
    intelDone: OBJECTIVES.filter((o) => inds.some((i) => i.type === o.type)).length + (requested ? 1 : 0),
    intelTotal: OBJECTIVES.length + 1,
    messageCount: msgs.filter((m) => m.index != null).length,
  }
}

export interface ChecklistRow {
  key: string
  label: string
  why: string
  done: boolean
  value: string | null
  messageIndex: number | null
}

export function checklistFor(s: Store, agent: Agent): ChecklistRow[] {
  const inds = indicatorsForAgent(s, agent.id)
  const rows: ChecklistRow[] = OBJECTIVES.map((o) => {
    const ind = inds.find((i) => i.type === o.type)
    const src = ind?.sources.find((x) => x.agentId === agent.id)
    return { key: o.type, label: o.label, why: o.why, done: !!ind, value: ind ? displayValue(ind) : null, messageIndex: src?.messageIndex ?? null }
  })
  const asked = s.messages.find((m) => m.agentId === agent.id && m.requests?.length)
  rows.push({
    key: 'data',
    label: 'Data the scammer asks for',
    why: 'Shows what the scam is designed to harvest from a victim.',
    done: !!asked,
    value: asked ? [...new Set(s.messages.filter((m) => m.agentId === agent.id).flatMap((m) => m.requests ?? []))].map((r) => DATA_LABEL[r]).join(', ') : null,
    messageIndex: asked?.index ?? null,
  })
  return rows
}

export function dataRequestsFor(s: Store, agentId: string): { type: DataRequestType; messageIndex: number | null; stage: StageId | undefined }[] {
  return s.messages
    .filter((m) => m.agentId === agentId)
    .flatMap((m) => (m.requests ?? []).map((type) => ({ type, messageIndex: m.index, stage: m.stage })))
}

export function messagesFor(s: Store, agentId: string): Message[] {
  return s.messages.filter((m) => m.agentId === agentId)
}

export function lastActivity(agent: Agent): string {
  return agent.updatedAt
}

/** Agents that share an indicator with this one. */
export function linkedAgents(s: Store, agentId: string): { indicator: Indicator; others: string[] }[] {
  return s.indicators
    .filter((i) => i.sources.some((x) => x.agentId === agentId))
    .map((i) => ({ indicator: i, others: [...new Set(i.sources.map((x) => x.agentId))].filter((id) => id !== agentId) }))
    .filter((x) => x.others.length > 0)
}

/* ---------- discovered numbers ---------- */

export interface DiscoveredNumber {
  indicator: Indicator
  foundBy: { agentId: string; messageIndex: number | null }[]
  /** Agent already assigned to this number, if any. */
  agentId: string | null
}

export function discoveredNumbers(s: Store): DiscoveredNumber[] {
  return s.indicators
    .filter((i) => i.type === 'phone' && i.sources.some((x) => !x.isTarget))
    .map((i) => ({
      indicator: i,
      foundBy: i.sources.filter((x) => !x.isTarget).map((x) => ({ agentId: x.agentId, messageIndex: x.messageIndex })),
      agentId: s.agents.find((a) => a.phoneKey === i.normalised)?.id ?? null,
    }))
}

/* ---------- knowledge ---------- */

export interface Example {
  agentId: string
  messageIndex: number | null
  text: string
}
export interface PatternRow {
  pattern: string
  agentIds: string[]
  examples: Example[]
}
export interface StepKnowledge {
  stage: StageId
  agentIds: string[]
  patterns: PatternRow[]
  requests: { type: DataRequestType; agentIds: string[] }[]
}
export interface Knowledge {
  agentCount: number
  messageCount: number
  steps: StepKnowledge[]
  requests: { type: DataRequestType; agentIds: string[]; stages: StageId[] }[]
  shared: { indicator: Indicator; agentIds: string[] }[]
}

export function knowledge(s: Store, scamType: ScamType | 'all'): Knowledge {
  const agents = s.agents.filter((a) => scamType === 'all' || a.scamType === scamType)
  const ids = new Set(agents.map((a) => a.id))
  const msgs = s.messages.filter((m) => ids.has(m.agentId) && m.role === 'scammer' && m.stage)

  const steps: StepKnowledge[] = STAGES.map(({ id }) => {
    const here = msgs.filter((m) => m.stage === id)
    const byPattern = new Map<string, PatternRow>()
    for (const m of here) {
      const key = m.pattern ?? 'Unlabelled'
      const row = byPattern.get(key) ?? { pattern: key, agentIds: [], examples: [] }
      if (!row.agentIds.includes(m.agentId)) row.agentIds.push(m.agentId)
      row.examples.push({ agentId: m.agentId, messageIndex: m.index, text: m.text })
      byPattern.set(key, row)
    }
    const byReq = new Map<DataRequestType, Set<string>>()
    for (const m of here) for (const r of m.requests ?? []) byReq.set(r, (byReq.get(r) ?? new Set()).add(m.agentId))
    return {
      stage: id,
      agentIds: [...new Set(here.map((m) => m.agentId))],
      patterns: [...byPattern.values()].sort((a, b) => b.agentIds.length - a.agentIds.length),
      requests: [...byReq].map(([type, set]) => ({ type, agentIds: [...set] })),
    }
  })

  const reqMap = new Map<DataRequestType, { agentIds: Set<string>; stages: Set<StageId> }>()
  for (const m of msgs) {
    for (const r of m.requests ?? []) {
      const e = reqMap.get(r) ?? { agentIds: new Set<string>(), stages: new Set<StageId>() }
      e.agentIds.add(m.agentId)
      e.stages.add(m.stage!)
      reqMap.set(r, e)
    }
  }

  return {
    agentCount: agents.length,
    messageCount: s.messages.filter((m) => ids.has(m.agentId) && m.index != null).length,
    steps,
    requests: [...reqMap]
      .map(([type, e]) => ({ type, agentIds: [...e.agentIds], stages: [...e.stages].sort((a, b) => STAGE_INDEX[a] - STAGE_INDEX[b]) }))
      .sort((a, b) => b.agentIds.length - a.agentIds.length),
    shared: s.indicators
      .map((indicator) => ({ indicator, agentIds: [...new Set(indicator.sources.map((x) => x.agentId))] }))
      .filter((x) => x.agentIds.length > 1 && ids.size > 0 && x.agentIds.some((a) => ids.has(a))),
  }
}
