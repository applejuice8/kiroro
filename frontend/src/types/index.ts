/**
 * One agent is one Telegram bot talking to one suspicious phone number.
 * Agents never share a conversation. What they learn is pooled afterwards into
 * the Knowledge view (scam playbook, requested data, shared infrastructure).
 */

export type AgentStatus =
  | 'queued'
  | 'contacting'
  | 'engaging'
  | 'paused'
  | 'completed'
  | 'stopped'
  | 'failed'

/** Stages of how a scam approaches a victim, in the order they usually happen. */
export type StageId = 'contact' | 'hook' | 'trust' | 'pressure' | 'data' | 'payment' | 'followup'

export type ScamType = 'investment' | 'bank_impersonation' | 'parcel' | 'unclassified'

export type PersonaId = 'investor' | 'bank_customer' | 'shopper'

export type DataRequestType =
  | 'full_name'
  | 'national_id'
  | 'address'
  | 'phone'
  | 'bank_login'
  | 'otp'
  | 'card'
  | 'id_photo'

export type IndicatorType = 'phone' | 'payment_account' | 'payment_method' | 'domain' | 'url' | 'organisation'

export type MessageRole = 'scammer' | 'agent' | 'system'

export interface Persona {
  id: PersonaId
  name: string
  description: string
}

export interface Agent {
  id: string
  /** The suspicious number this agent talks to, as the analyst entered it. */
  phone: string
  /** Digits only, used to match the same number across agents. */
  phoneKey: string
  status: AgentStatus
  scamType: ScamType
  persona: Persona
  /** Telegram account the bot runs under. */
  botHandle: string
  /** Where the number came from, written by the analyst. */
  note: string | null
  /** Agent that surfaced this number, when spawned from a discovered contact. */
  spawnedFrom: string | null
  failureReason: string | null
  /** The conversation is replayed from a script, not a live Telegram chat. */
  synthetic: boolean
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  agentId: string
  role: MessageRole
  /** 1-based position among scammer and agent messages. Null for system rows. */
  index: number | null
  text: string
  createdAt: string
  /** Scam stage this scammer message belongs to. */
  stage?: StageId
  /** Short name of the tactic, shared across agents so patterns can be counted. */
  pattern?: string
  /** Personal or financial data this message asks for. */
  requests?: DataRequestType[]
}

export interface IndicatorSource {
  agentId: string
  messageIndex: number | null
  at: string
  /** The number is the agent's own target rather than something it was handed. */
  isTarget?: boolean
}

export interface Indicator {
  id: string
  type: IndicatorType
  value: string
  normalised: string
  firstSeenAt: string
  sources: IndicatorSource[]
}

export interface ScriptStep {
  scammer: string
  agent: string
  stage: StageId
  pattern: string
  requests?: DataRequestType[]
  reveals?: { type: IndicatorType; value: string }[]
}

export interface Scenario {
  scamType: ScamType
  personaId: PersonaId
  opening: string
  steps: ScriptStep[]
}

export interface Store {
  version: number
  agents: Agent[]
  messages: Message[]
  indicators: Indicator[]
  /** Remaining scripted scammer replies per agent (demo only). */
  scripts: Record<string, ScriptStep[]>
}
