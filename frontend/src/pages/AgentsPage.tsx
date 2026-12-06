import { Bot, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AgentTable, type AgentRow } from '@/components/agents/AgentTable'
import { useSpawn } from '@/components/agents/SpawnContext'
import { PageHeader } from '@/components/shared/PageHeader'
import { Panel } from '@/components/shared/Panel'
import { Badge } from '@/components/shared/badges'
import { EmptyState, ErrorState, SkeletonRows } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { useAgentActions } from '@/hooks/useAgentActions'
import { useStoreQuery } from '@/hooks/useStoreQuery'
import { cn } from '@/lib/cn'
import { FINISHED, RUNNING } from '@/lib/domain'
import { discoveredNumbers, displayValue, progressFor } from '@/lib/selectors'
import type { AgentStatus } from '@/types'

type Filter = 'all' | 'running' | 'paused' | 'finished' | 'failed'
const FILTERS: { id: Filter; label: string; match: (s: AgentStatus) => boolean }[] = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'running', label: 'Running', match: (s) => RUNNING.includes(s) },
  { id: 'paused', label: 'Paused', match: (s) => s === 'paused' },
  { id: 'finished', label: 'Finished', match: (s) => FINISHED.includes(s) },
  { id: 'failed', label: 'Failed', match: (s) => s === 'failed' },
]

export function AgentsPage() {
  const spawn = useSpawn()
  const act = useAgentActions()
  const [filter, setFilter] = useState<Filter>('all')
  const [stopId, setStopId] = useState<string | null>(null)

  const { data, isLoading, isError, refetch } = useStoreQuery(['agents'], (s) => ({
    rows: [...s.agents]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((agent): AgentRow => ({ agent, progress: progressFor(s, agent) })),
    discovered: discoveredNumbers(s),
  }))

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, (data?.rows ?? []).filter((r) => f.match(r.agent.status)).length])) as Record<Filter, number>,
    [data],
  )
  const active = FILTERS.find((f) => f.id === filter)!
  const rows = (data?.rows ?? []).filter((r) => active.match(r.agent.status))
  const open = (data?.discovered ?? []).filter((d) => !d.agentId)

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 p-6">
      <PageHeader
        title="Agents"
        description="Each agent is one Telegram bot talking to one suspicious number. What they learn feeds the Knowledge tab."
        actions={<Button variant="primary" onClick={() => spawn()}><Plus /> Spawn agent</Button>}
      />

      <Panel flush>
        <div role="group" aria-label="Filter agents by status" className="flex gap-1 overflow-x-auto border-b border-line px-3">
          {FILTERS.filter((f) => f.id !== 'failed' || counts.failed > 0 || filter === 'failed').map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn('relative flex h-11 items-center gap-2 px-3 text-[13px] font-medium whitespace-nowrap transition-colors', filter === f.id ? 'text-ink' : 'text-ink-2 hover:text-ink')}
            >
              {f.label}
              <span className="rounded-full bg-surface-2 px-1.5 text-[11px] text-ink-2 tnum">{data ? counts[f.id] : '–'}</span>
              {filter === f.id && <span aria-hidden className="absolute inset-x-3 bottom-0 h-0.5 bg-accent" />}
            </button>
          ))}
        </div>

        {isError ? (
          <ErrorState title="Agents could not load" onRetry={() => void refetch()} />
        ) : isLoading || !data ? (
          <SkeletonRows rows={4} />
        ) : data.rows.length === 0 ? (
          <EmptyState
            icon={Bot}
            title="No agents yet"
            description="Spawn an agent with a suspicious phone number. It will chat with that number on Telegram and record how the scam works."
            action={<Button variant="primary" onClick={() => spawn()}><Plus /> Spawn your first agent</Button>}
          />
        ) : rows.length === 0 ? (
          <EmptyState title={`No ${active.label.toLowerCase()} agents.`} action={<Button onClick={() => setFilter('all')}>Show all agents</Button>} />
        ) : (
          <AgentTable rows={rows} onStop={setStopId} />
        )}
      </Panel>

      <Panel
        title="Numbers scammers handed over"
        action={<span className="text-meta text-ink-3">Found inside conversations. Each is a lead until an agent talks to it.</span>}
        flush
      >
        {!data ? (
          <SkeletonRows rows={2} />
        ) : data.discovered.length === 0 ? (
          <p className="p-4 text-[13px] text-ink-3">When a scammer passes the victim to another number, it appears here with a button to spawn an agent for it.</p>
        ) : (
          <ul className="divide-y divide-line/70">
            {data.discovered.map((d) => (
              <li key={d.indicator.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
                <span className="mono min-w-44 text-[13.5px] text-ink">{displayValue(d.indicator)}</span>
                <span className="text-[13px] text-ink-2">
                  Found by{' '}
                  {d.foundBy.map((f, i) => (
                    <span key={f.agentId}>
                      {i > 0 && ', '}
                      <Link to={`/agents/${f.agentId}`} className="mono text-info hover:underline">{f.agentId}</Link>
                      {f.messageIndex != null && <span className="text-ink-3"> #{String(f.messageIndex).padStart(2, '0')}</span>}
                    </span>
                  ))}
                </span>
                <Badge className="ml-auto">Unverified</Badge>
                {d.agentId ? (
                  <Link to={`/agents/${d.agentId}`} className="link text-[13px]">Already monitored by {d.agentId}</Link>
                ) : (
                  <Button size="sm" onClick={() => spawn({ phone: d.indicator.value, spawnedFrom: d.foundBy[0]?.agentId })}>
                    <Bot /> Spawn agent
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {open.length === 0 && data && data.discovered.length > 0 && (
          <p className="border-t border-line px-4 py-3 text-meta text-ink-3">Every handed-over number has an agent.</p>
        )}
      </Panel>

      <ConfirmDialog
        open={!!stopId}
        onOpenChange={(o) => !o && setStopId(null)}
        title="Stop this agent?"
        description="The bot stops messaging the number. The transcript and everything it collected are kept, but it cannot be restarted."
        confirmLabel="Stop agent"
        destructive
        onConfirm={() => stopId && act.stop.mutate(stopId)}
      />
    </div>
  )
}
