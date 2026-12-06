import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/shared/badges'
import { cn } from '@/lib/cn'
import { DATA_LABEL, DATA_SEVERITY, pad2, STAGES } from '@/lib/domain'
import type { StepKnowledge } from '@/lib/selectors'

export function PlaybookStep({ step, index, total, last }: { step: StepKnowledge; index: number; total: number; last: boolean }) {
  const info = STAGES[index]
  const [open, setOpen] = useState<string | null>(null)
  const seen = step.agentIds.length > 0

  return (
    <li className="relative flex gap-4 pb-8 last:pb-0">
      {!last && <span aria-hidden className="absolute top-9 bottom-0 left-[15px] w-px bg-line" />}
      <span
        aria-hidden
        className={cn(
          'relative flex size-8 shrink-0 items-center justify-center rounded-full border text-[13px] font-semibold tnum',
          seen ? 'border-accent/50 bg-accent/10 text-accent' : 'border-line bg-surface-1 text-ink-3',
        )}
      >
        {index + 1}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className={cn('text-[15px] font-semibold', seen ? 'text-ink' : 'text-ink-3')}>
            <span className="sr-only">Step {index + 1}: </span>
            {info.label}
          </h3>
          <span className="text-meta text-ink-3 tnum">{seen ? `Seen by ${step.agentIds.length} of ${total} agents` : 'Not seen yet'}</span>
        </div>
        <p className="mt-0.5 text-[13px] text-ink-2">{info.summary}</p>

        {seen && (
          <ul className="mt-3 flex flex-col gap-2">
            {step.patterns.map((p) => {
              const expanded = open === p.pattern
              const panelId = `ex-${step.stage}-${p.pattern.replace(/\W+/g, '-')}`
              return (
                <li key={p.pattern} className="rounded-lg border border-line bg-surface-1">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpen(expanded ? null : p.pattern)}
                    className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3.5 py-2 text-left transition-colors hover:bg-surface-2/70"
                  >
                    <span className="min-w-0 flex-1 text-[13.5px] text-ink">{p.pattern}</span>
                    <Badge tone={p.agentIds.length > 1 ? 'violet' : 'neutral'}>
                      {p.agentIds.length} agent{p.agentIds.length === 1 ? '' : 's'}
                    </Badge>
                    <ChevronDown aria-hidden className={cn('size-4 shrink-0 text-ink-3 transition-transform duration-150', expanded && 'rotate-180')} />
                  </button>
                  {expanded && (
                    <ul id={panelId} className="flex flex-col gap-2 border-t border-line px-3.5 py-3">
                      {p.examples.map((e, i) => (
                        <li key={i} className="text-[13px]">
                          <p className="text-meta text-ink-3">
                            <Link to={`/agents/${e.agentId}`} className="mono text-info hover:underline">{e.agentId}</Link> · Message {pad2(e.messageIndex)}
                          </p>
                          <blockquote className="mt-0.5 text-ink-2">“{e.text}”</blockquote>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {step.requests.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[12.5px] text-ink-3">Asks for</span>
            {step.requests.map((r) => (
              <Badge key={r.type} tone={DATA_SEVERITY[r.type] === 'high' ? 'danger' : 'warn'}>
                {DATA_LABEL[r.type]}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </li>
  )
}
