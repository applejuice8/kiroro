import { Bot, CheckCircle2, Circle, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, SeverityBadge } from '@/components/shared/badges'
import { Panel } from '@/components/shared/Panel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'
import { DATA_LABEL, DATA_SEVERITY, INDICATOR_LABEL, pad2, STAGES } from '@/lib/domain'
import { displayValue, type ChecklistRow } from '@/lib/selectors'
import type { Indicator, Message, StageId } from '@/types'

export function StageSteps({ messages, current }: { messages: Message[]; current: StageId | null }) {
  const tagged = messages.filter((m) => m.role === 'scammer' && m.stage)
  return (
    <Panel title="How this scam is unfolding">
      <ol className="flex flex-col">
        {STAGES.map((st, i) => {
          const seen = tagged.filter((m) => m.stage === st.id)
          const done = seen.length > 0
          return (
            <li key={st.id} className="relative flex gap-3 pb-4 last:pb-0">
              {i < STAGES.length - 1 && <span aria-hidden className="absolute top-6 bottom-0 left-[9px] w-px bg-line" />}
              {done ? (
                <CheckCircle2 aria-hidden className={cn('relative mt-0.5 size-5 shrink-0 rounded-full bg-surface-1', st.id === current ? 'text-accent' : 'text-accent/60')} />
              ) : (
                <Circle aria-hidden className="relative mt-0.5 size-5 shrink-0 rounded-full bg-surface-1 text-ink-3" />
              )}
              <div className="min-w-0">
                <p className={cn('text-[13.5px]', done ? 'font-medium text-ink' : 'text-ink-3')}>
                  {st.label}
                  {st.id === current && <span className="ml-2 text-meta font-normal text-accent">Latest</span>}
                  <span className="sr-only">{done ? ' (seen)' : ' (not seen yet)'}</span>
                </p>
                {done ? (
                  <ul className="mt-0.5">
                    {seen.map((m) => (
                      <li key={m.id} className="text-[12.5px] text-ink-2">
                        {m.pattern} <span className="mono text-ink-3">#{pad2(m.index)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-0.5 text-[12.5px] text-ink-3">Not seen yet</p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </Panel>
  )
}

export function ObjectivesPanel({ rows }: { rows: ChecklistRow[] }) {
  const next = rows.find((r) => !r.done)
  const done = rows.filter((r) => r.done).length
  return (
    <Panel title="Intelligence to collect" action={<span className="text-[12.5px] text-ink-2 tnum">{done} of {rows.length}</span>} bodyClassName="flex flex-col gap-4">
      {next ? (
        <div className="rounded-lg border border-line bg-canvas p-3">
          <h3 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
            <Target aria-hidden className="size-4 text-violet" /> Next objective
          </h3>
          <p className="mt-2 text-[14px] font-medium text-ink">{next.label}</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-2">{next.why}</p>
        </div>
      ) : (
        <p className="text-[13px] text-ink-2">Everything on the list has been collected.</p>
      )}
      <ul className="flex flex-col">
        {rows.map((r) => (
          <li key={r.key} className="flex items-start gap-2.5 border-b border-line/60 py-2 last:border-0">
            {r.done ? <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" /> : <Circle aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" />}
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline justify-between gap-2 text-[13px]">
                <span className={r.done ? 'text-ink' : 'text-ink-2'}>{r.label}</span>
                <span className={cn('shrink-0 text-meta', r.done ? 'text-accent' : 'text-ink-3')}>{r.done ? 'Collected' : 'Pending'}</span>
              </p>
              {r.value && (
                <p className="mt-0.5 text-[12.5px] text-ink-2 break-words">
                  <span className="mono">{r.value}</span>
                  {r.messageIndex != null && <span className="text-ink-3"> · Message {pad2(r.messageIndex)}</span>}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

export function DataRequestsPanel({ items }: { items: { type: keyof typeof DATA_LABEL; messageIndex: number | null }[] }) {
  return (
    <Panel title="Data the scammer asked for">
      {items.length === 0 ? (
        <p className="text-[13px] text-ink-3">No data requests yet.</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {items.map((r, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 text-[13px] text-ink">
              {DATA_LABEL[r.type]}
              <SeverityBadge level={DATA_SEVERITY[r.type]} />
              <span className="mono ml-auto text-meta text-ink-3">#{pad2(r.messageIndex)}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

export function FoundPanel({
  indicators,
  monitored,
  links,
  onSpawn,
}: {
  indicators: Indicator[]
  /** phone normalised -> agent id */
  monitored: Record<string, string>
  links: { indicator: Indicator; others: string[] }[]
  onSpawn: (phone: string) => void
}) {
  const phones = indicators.filter((i) => i.type === 'phone')
  const rest = indicators.filter((i) => i.type !== 'phone' && i.type !== 'payment_method')
  return (
    <Panel title="Found in this conversation" bodyClassName="flex flex-col gap-4">
      {indicators.length === 0 && <p className="text-[13px] text-ink-3">Nothing extracted yet.</p>}
      {phones.length > 0 && (
        <div>
          <h3 className="mb-2 text-[13px] font-semibold text-ink">Numbers reported by victims</h3>
          <ul className="flex flex-col gap-2">
            {phones.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2">
                <span className="mono text-[13px] text-ink">{p.value}</span>
                <Badge>Unverified</Badge>
                {monitored[p.normalised] ? (
                  <Link to={`/agents/${monitored[p.normalised]}`} className="link ml-auto text-[13px]">Monitored by {monitored[p.normalised]}</Link>
                ) : (
                  <Button size="sm" className="ml-auto" onClick={() => onSpawn(p.value)}><Bot /> Spawn agent</Button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {rest.length > 0 && (
        <div>
          <h3 className="mb-2 text-[13px] font-semibold text-ink">Accounts, websites and organisations</h3>
          <ul className="flex flex-col gap-2">
            {rest.map((i) => (
              <li key={i.id} className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="mono text-ink break-all">{displayValue(i)}</span>
                <span className="shrink-0 text-meta text-ink-3">{INDICATOR_LABEL[i.type]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {links.length > 0 && (
        <div className="rounded-lg border border-violet/30 bg-violet/[0.07] p-3">
          <h3 className="text-[13px] font-semibold text-ink">Also seen by other agents</h3>
          <ul className="mt-1.5 flex flex-col gap-1">
            {links.map((l) => (
              <li key={l.indicator.id} className="text-[12.5px] text-ink-2">
                <span className="mono text-ink">{displayValue(l.indicator)}</span> in{' '}
                {l.others.map((o, i) => (
                  <span key={o}>{i > 0 && ', '}<Link to={`/agents/${o}`} className="mono text-info hover:underline">{o}</Link></span>
                ))}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-meta text-ink-3">A shared indicator is a lead, not proof of common ownership.</p>
        </div>
      )}
    </Panel>
  )
}
