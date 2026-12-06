import { Bot, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { AgentTable, type AgentRow } from '@/components/agents/AgentTable'
import { useSpawn } from '@/components/agents/SpawnContext'
import { PageHeader } from '@/components/shared/PageHeader'
import { Panel } from '@/components/shared/Panel'
import { EmptyState, ErrorState, SkeletonRows } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { useAgentActions } from '@/hooks/useAgentActions'
import { useStoreQuery } from '@/hooks/useStoreQuery'
import { cn } from '@/lib/cn'
import { FINISHED, RUNNING } from '@/lib/domain'
import { progressFor } from '@/lib/selectors'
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
  }))

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, (data?.rows ?? []).filter((r) => f.match(r.agent.status)).length])) as Record<Filter, number>,
    [data],
  )
  const active = FILTERS.find((f) => f.id === filter)!
  const rows = (data?.rows ?? []).filter((r) => active.match(r.agent.status))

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
