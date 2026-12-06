import { BookOpenText } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PlaybookStep } from '@/components/knowledge/PlaybookStep'
import { Badge, SeverityBadge } from '@/components/shared/badges'
import { PageHeader } from '@/components/shared/PageHeader'
import { Panel } from '@/components/shared/Panel'
import { EmptyState, ErrorState, SkeletonRows } from '@/components/shared/states'
import { buttonStyles } from '@/components/ui/button'
import { useStoreQuery } from '@/hooks/useStoreQuery'
import { cn } from '@/lib/cn'
import { DATA_LABEL, DATA_SEVERITY, INDICATOR_LABEL, SCAM_TYPE_LABEL, SHARED_DISCLAIMER, stageLabel } from '@/lib/domain'
import { displayValue, knowledge } from '@/lib/selectors'
import type { ScamType } from '@/types'

const TYPES: (ScamType | 'all')[] = ['all', 'investment', 'bank_impersonation', 'parcel']

export function KnowledgePage() {
  const [type, setType] = useState<ScamType | 'all'>('all')
  const { data, isLoading, isError, refetch } = useStoreQuery(['knowledge', type], (s) => ({
    k: knowledge(s, type),
    counts: Object.fromEntries(TYPES.map((t) => [t, s.agents.filter((a) => t === 'all' || a.scamType === t).length])) as Record<ScamType | 'all', number>,
    total: s.agents.length,
  }))

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 p-6">
      <PageHeader
        title="Knowledge"
        description="What the agents have uncovered about how scammers approach victims and what they ask for"
      />

      <div role="group" aria-label="Filter by scam type" className="flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={type === t}
            onClick={() => setType(t)}
            className={cn(
              'flex h-10 items-center gap-2 rounded-lg border px-4 text-[13.5px] transition-colors',
              type === t ? 'border-accent bg-accent/10 text-ink' : 'border-line bg-surface-1 text-ink-2 hover:border-ink-3 hover:text-ink',
            )}
          >
            {t === 'all' ? 'All scams' : SCAM_TYPE_LABEL[t]}
            <span className="rounded-full bg-surface-2 px-1.5 text-[11px] tnum">{data ? data.counts[t] : '–'}</span>
          </button>
        ))}
      </div>

      {isError ? (
        <ErrorState title="Knowledge could not load" onRetry={() => void refetch()} />
      ) : isLoading || !data ? (
        <SkeletonRows rows={6} />
      ) : data.k.agentCount === 0 ? (
        <Panel>
          <EmptyState
            icon={BookOpenText}
            title={data.total === 0 ? 'Nothing learned yet' : 'No agents for this scam type'}
            description="Knowledge fills in as agents talk to suspicious numbers. Each scammer message is sorted into a stage of the scam."
            action={<Link to="/agents" className={buttonStyles({ variant: 'primary' })}>Go to Agents</Link>}
          />
        </Panel>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
          <Panel title="How the scam unfolds" action={<span className="text-meta text-ink-3 tnum">{data.k.agentCount} agents · {data.k.messageCount} messages</span>}>
            <p className="mb-6 max-w-[70ch] text-[13px] text-ink-2">
              Each step groups what scammers did at that point of the conversation. Open a pattern to read the exact messages.
              These come from a small number of conversations, so treat them as observed patterns, not rules.
            </p>
            <ol>
              {data.k.steps.map((step, i) => (
                <PlaybookStep key={step.stage} step={step} index={i} total={data.k.agentCount} last={i === data.k.steps.length - 1} />
              ))}
            </ol>
          </Panel>

          <div className="flex flex-col gap-6">
            <Panel title="Data scammers ask for" flush>
              {data.k.requests.length === 0 ? (
                <p className="p-4 text-[13px] text-ink-3">No agent has been asked for personal or financial data yet.</p>
              ) : (
                <ul className="divide-y divide-line/70">
                  {data.k.requests.map((r) => (
                    <li key={r.type} className="flex flex-col gap-1.5 px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[13.5px] font-medium text-ink">{DATA_LABEL[r.type]}</span>
                        <SeverityBadge level={DATA_SEVERITY[r.type]} />
                      </div>
                      <p className="text-[12.5px] text-ink-2">
                        Asked of {r.agentIds.length} of {data.k.agentCount} agents, at {r.stages.map((s) => stageLabel(s).toLowerCase()).join(' and ')}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel title="Shared across agents" flush>
              {data.k.shared.length === 0 ? (
                <p className="p-4 text-[13px] text-ink-3">No two agents have been given the same number, account or website yet.</p>
              ) : (
                <>
                  <ul className="divide-y divide-line/70">
                    {data.k.shared.map(({ indicator, agentIds }) => (
                      <li key={indicator.id} className="flex flex-col gap-1.5 px-4 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="mono text-[13.5px] text-ink">{displayValue(indicator)}</span>
                          <Badge tone="violet">{INDICATOR_LABEL[indicator.type]}</Badge>
                        </div>
                        <p className="text-[12.5px] text-ink-2">
                          Seen by{' '}
                          {agentIds.map((id, i) => (
                            <span key={id}>{i > 0 && ', '}<Link to={`/agents/${id}`} className="mono text-info hover:underline">{id}</Link></span>
                          ))}
                        </p>
                      </li>
                    ))}
                  </ul>
                  <p className="border-t border-line px-4 py-3 text-meta text-ink-3">{SHARED_DISCLAIMER}</p>
                </>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  )
}
