import { normaliseIndicator } from '@/lib/domain'
import type {
  Agent,
  DataRequestType,
  Indicator,
  IndicatorType,
  Message,
  MessageRole,
  ScriptStep,
  StageId,
  Store,
} from '@/types'

/** Pure state transitions: message log, indicator extraction and cross-agent matching. */

let counter = 0
export function uid(prefix: string): string {
  counter += 1
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 5)}`
}

export function getAgent(s: Store, id: string): Agent {
  const a = s.agents.find((x) => x.id === id)
  if (!a) throw new Error(`Agent ${id} not found`)
  return a
}

export function nextAgentId(s: Store): string {
  const n = Math.max(0, ...s.agents.map((a) => Number(a.id.replace(/\D/g, '')) || 0)) + 1
  return `AGT-${String(n).padStart(3, '0')}`
}

export function addMessage(
  s: Store,
  agentId: string,
  role: MessageRole,
  text: string,
  at: string,
  tags: { stage?: StageId; pattern?: string; requests?: DataRequestType[] } = {},
): Message {
  const numbered = s.messages.filter((m) => m.agentId === agentId && m.index != null).length
  const msg: Message = {
    id: uid('msg'),
    agentId,
    role,
    index: role === 'system' ? null : numbered + 1,
    text,
    createdAt: at,
    ...tags,
  }
  s.messages.push(msg)
  getAgent(s, agentId).updatedAt = at
  return msg
}

export interface SharedFound {
  indicator: Indicator
  agentIds: string[]
}

/**
 * Record an indicator seen by an agent. Phones, payment accounts, websites and
 * links are matched across agents by normalised value. Returns a result only
 * when this call is what makes the indicator shared.
 */
export function extractIndicator(
  s: Store,
  agentId: string,
  type: IndicatorType,
  value: string,
  messageIndex: number | null,
  at: string,
  isTarget = false,
): SharedFound | null {
  const normalised = normaliseIndicator(type, value)
  const matchAcrossAgents = type !== 'organisation' && type !== 'payment_method'

  let ind = s.indicators.find(
    (i) =>
      i.type === type &&
      i.normalised === normalised &&
      (matchAcrossAgents || i.sources.every((src) => src.agentId === agentId)),
  )
  if (!ind) {
    ind = { id: uid('ind'), type, value: value.trim(), normalised, firstSeenAt: at, sources: [] }
    s.indicators.push(ind)
  }
  if (ind.sources.some((src) => src.agentId === agentId)) return null

  const before = new Set(ind.sources.map((x) => x.agentId)).size
  ind.sources.push({ agentId, messageIndex, at, isTarget })
  const after = new Set(ind.sources.map((x) => x.agentId))
  if (matchAcrossAgents && before >= 1 && after.size > before) return { indicator: ind, agentIds: [...after] }
  return null
}

/** Play one scripted scammer reply and the agent's answer. */
export function playStep(s: Store, agentId: string, step: ScriptStep, at: string): SharedFound[] {
  const agent = getAgent(s, agentId)
  const msg = addMessage(s, agentId, 'scammer', step.scammer, at, {
    stage: step.stage,
    pattern: step.pattern,
    requests: step.requests,
  })
  const found: SharedFound[] = []
  for (const r of step.reveals ?? []) {
    const hit = extractIndicator(s, agentId, r.type, r.value, msg.index, at)
    if (hit) found.push(hit)
  }
  addMessage(s, agentId, 'agent', step.agent, new Date(new Date(at).getTime() + 20_000).toISOString())
  agent.updatedAt = new Date(new Date(at).getTime() + 20_000).toISOString()
  return found
}

/** Numbers handed over by scammers that no agent is assigned to yet. */
export function agentForPhone(s: Store, normalised: string): Agent | undefined {
  return s.agents.find((a) => a.phoneKey === normalised)
}
