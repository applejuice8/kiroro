import { CheckCircle2, Clock, MessagesSquare, Pause, Send, ShieldAlert, Square, TriangleAlert, XCircle, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { STATUS_LABEL } from '@/lib/domain'
import type { AgentStatus } from '@/types'

const base = 'inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 text-xs font-medium'

const TONES = {
  accent: 'border-accent/30 bg-accent/10 text-accent',
  violet: 'border-violet/35 bg-violet/12 text-[#a89dff]',
  warn: 'border-warn/35 bg-warn/10 text-warn',
  danger: 'border-danger/40 bg-danger/12 text-[#ff7482]',
  info: 'border-info/35 bg-info/10 text-info',
  neutral: 'border-line bg-surface-2 text-ink-2',
} as const
export type Tone = keyof typeof TONES

export function Badge({ tone = 'neutral', icon: Icon, children, className }: { tone?: Tone; icon?: LucideIcon; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn(base, TONES[tone], className)}>
      {Icon && <Icon aria-hidden className="size-3.5" />}
      {children}
    </span>
  )
}

const STATUS: Record<AgentStatus, { tone: Tone; icon: LucideIcon }> = {
  queued: { tone: 'neutral', icon: Clock },
  contacting: { tone: 'info', icon: Send },
  engaging: { tone: 'accent', icon: MessagesSquare },
  paused: { tone: 'warn', icon: Pause },
  completed: { tone: 'violet', icon: CheckCircle2 },
  stopped: { tone: 'neutral', icon: Square },
  failed: { tone: 'danger', icon: XCircle },
}

export function AgentStatusBadge({ status }: { status: AgentStatus }) {
  const s = STATUS[status]
  return (
    <Badge tone={s.tone} icon={s.icon}>
      {STATUS_LABEL[status]}
    </Badge>
  )
}

/** High means the data lets someone take over an account or identity. */
export function SeverityBadge({ level }: { level: 'high' | 'medium' }) {
  return level === 'high' ? (
    <Badge tone="danger" icon={ShieldAlert}>High risk data</Badge>
  ) : (
    <Badge tone="warn" icon={TriangleAlert}>Personal data</Badge>
  )
}
