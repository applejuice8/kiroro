import type {
  AgentStatus,
  DataRequestType,
  IndicatorType,
  Persona,
  PersonaId,
  ScamType,
  StageId,
} from '@/types'

export const STATUS_LABEL: Record<AgentStatus, string> = {
  queued: 'Queued',
  contacting: 'Contacting',
  engaging: 'Engaging',
  paused: 'Paused',
  completed: 'Finished',
  stopped: 'Stopped',
  failed: 'Failed',
}

export const RUNNING: AgentStatus[] = ['queued', 'contacting', 'engaging']
export const FINISHED: AgentStatus[] = ['completed', 'stopped']

export const SCAM_TYPE_LABEL: Record<ScamType, string> = {
  investment: 'Investment scam',
  bank_impersonation: 'Bank impersonation',
  parcel: 'Parcel delivery',
  unclassified: 'Not yet classified',
}

export const PERSONAS: Record<PersonaId, Persona> = {
  investor: {
    id: 'investor',
    name: 'Aisha',
    description: 'Curious first-time investor. Asks plain questions about how and where to pay.',
  },
  bank_customer: {
    id: 'bank_customer',
    name: 'Daniel',
    description: 'Cautious bank customer. Keeps asking who is calling and how to verify.',
  },
  shopper: {
    id: 'shopper',
    name: 'Mei Ling',
    description: 'Busy online shopper. Asks short, practical questions and never shares real details.',
  },
}

export const PERSONA_FOR_SCAM: Record<ScamType, PersonaId> = {
  investment: 'investor',
  bank_impersonation: 'bank_customer',
  parcel: 'shopper',
  unclassified: 'shopper',
}

/* ---------- scam stages ---------- */

export interface StageInfo {
  id: StageId
  label: string
  /** What this stage means, in plain words. */
  summary: string
}

export const STAGES: StageInfo[] = [
  { id: 'contact', label: 'First contact', summary: 'How the scammer reaches the target or answers the bot.' },
  { id: 'hook', label: 'Hook', summary: 'The reason given for the conversation.' },
  { id: 'trust', label: 'Trust building', summary: 'Claims, credentials and links that make it look legitimate.' },
  { id: 'pressure', label: 'Pressure', summary: 'Urgency, fear or secrecy so the target does not stop to check.' },
  { id: 'data', label: 'Data request', summary: 'Personal or financial details the scammer asks for.' },
  { id: 'payment', label: 'Payment', summary: 'Where the money is told to go and how.' },
  { id: 'followup', label: 'Follow-up', summary: 'Hand-offs to other contacts and further fees.' },
]

export const STAGE_INDEX: Record<StageId, number> = Object.fromEntries(STAGES.map((s, i) => [s.id, i])) as Record<StageId, number>
export const stageLabel = (id: StageId) => STAGES[STAGE_INDEX[id]].label

/* ---------- requested data ---------- */

export const DATA_LABEL: Record<DataRequestType, string> = {
  full_name: 'Full name',
  national_id: 'National ID number',
  address: 'Home address',
  phone: 'Phone number',
  bank_login: 'Online banking login',
  otp: 'One-time passcode (OTP)',
  card: 'Card number and CVV',
  id_photo: 'ID or selfie photo',
}

/** High means the data lets someone take over an account or identity. */
export const DATA_SEVERITY: Record<DataRequestType, 'high' | 'medium'> = {
  full_name: 'medium',
  national_id: 'high',
  address: 'medium',
  phone: 'medium',
  bank_login: 'high',
  otp: 'high',
  card: 'high',
  id_photo: 'high',
}

/* ---------- indicators ---------- */

export const INDICATOR_LABEL: Record<IndicatorType, string> = {
  phone: 'Contact number',
  payment_account: 'Payment account',
  payment_method: 'Payment method',
  domain: 'Website',
  url: 'Link',
  organisation: 'Claimed organisation',
}

/** What each agent tries to collect, in checklist order. */
export const OBJECTIVES: { type: IndicatorType; label: string; why: string }[] = [
  { type: 'organisation', label: 'Claimed organisation', why: 'Naming who they claim to be shows which brand is being abused.' },
  { type: 'domain', label: 'Website', why: 'A website shows where victims are sent to enter details or pay.' },
  { type: 'payment_account', label: 'Payment account', why: 'The payment destination is the strongest lead for linking agents.' },
  { type: 'payment_method', label: 'Payment method', why: 'The method shows how money is moved out.' },
  { type: 'phone', label: 'Handler contact', why: 'A second number shows who the victim is passed to.' },
]

export const SHARED_DISCLAIMER =
  'A shared indicator is a lead. It does not prove common ownership or criminal attribution.'

export const DEMO_NOTICE =
  'Demo mode. Telegram is not connected, so agents replay scripted, synthetic conversations.'

export function normaliseIndicator(type: IndicatorType, value: string): string {
  const v = value.trim()
  switch (type) {
    case 'domain':
      return v.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '')
    case 'url':
      return v.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '')
    case 'phone':
      return phoneKey(v)
    case 'payment_account':
      return v.toUpperCase().replace(/[^A-Z0-9]/g, '')
    default:
      return v.toLowerCase().replace(/\s+/g, ' ')
  }
}

/** Digits only. A local leading 0 is read as Malaysia (+60). */
export function phoneKey(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (raw.trim().startsWith('+')) return digits
  if (digits.startsWith('00')) return digits.slice(2)
  if (digits.startsWith('0')) return `60${digits.slice(1)}`
  return digits
}

export function validatePhone(raw: string): string | null {
  const v = raw.trim()
  if (!v) return 'Enter the suspicious phone number.'
  if (!/^\+?[\d\s()-]+$/.test(v)) return 'Use digits, spaces and an optional leading +.'
  const n = phoneKey(v).length
  if (n < 8 || n > 15) return 'A phone number has 8 to 15 digits, including the country code.'
  return null
}

export function maskValue(type: IndicatorType, value: string): string {
  if (type === 'payment_account') return `•••• ${value.replace(/[^A-Za-z0-9]/g, '').slice(-4)}`
  return value
}

/* ---------- time ---------- */

export function timeAgo(iso: string, now = Date.now()): string {
  const abs = Math.abs(now - new Date(iso).getTime()) / 1000
  if (abs < 45) return 'just now'
  if (abs < 3600) return `${Math.round(abs / 60)} min ago`
  if (abs < 86400) return `${Math.round(abs / 3600)} hr ago`
  return `${Math.round(abs / 86400)} d ago`
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

export function pad2(n: number | null): string {
  return n == null ? '—' : String(n).padStart(2, '0')
}
