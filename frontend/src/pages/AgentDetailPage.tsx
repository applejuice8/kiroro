import { ArrowLeft } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AgentTranscript } from '@/components/agents/AgentTranscript'
import { DataRequestsPanel, FoundPanel, ObjectivesPanel, StageSteps } from '@/components/agents/AgentPanels'
import { useSpawn } from '@/components/agents/SpawnContext'
import { AgentStatusBadge, Badge } from '@/components/shared/badges'
import { ErrorState, Skeleton } from '@/components/shared/states'
import { ConfirmDialog } from '@/components/ui/dialog'
import { useAgentActions } from '@/hooks/useAgentActions'
import { useStoreQuery } from '@/hooks/useStoreQuery'
import { SCAM_TYPE_LABEL } from '@/lib/domain'
import { checklistFor, dataRequestsFor, indicatorsForAgent, linkedAgents, messagesFor, progressFor } from '@/lib/selectors'
import { NotFound } from '@/pages/NotFoundPage'

export function AgentDetailPage() {
  const { id = '' } = useParams()
  const spawn = useSpawn()
  const act = useAgentActions()
  const [confirmStop, setConfirmStop] = useState(false)

  const { data, isLoading, isError, refetch } = useStoreQuery(['agent', id], (s) => {
    const agent = s.agents.find((a) => a.id === id)
    if (!agent) return null
    const indicators = indicatorsForAgent(s, id)
    return {
      agent,
      messages: messagesFor(s, id),
      progress: progressFor(s, agent),
      checklist: checklistFor(s, agent),
      requests: dataRequestsFor(s, id),
      indicators,
      links: linkedAgents(s, id).filter((l) => l.indicator.type !== 'phone' || l.indicator.sources.some((x) => x.agentId === id && !x.isTarget)),
      monitored: Object.fromEntries(s.agents.map((a) => [a.phoneKey, a.id])),
      remaining: s.scripts[id]?.length ?? 0,
    }
  })

  useEffect(() => window.scrollTo(0, 0), [id])

  if (isError) return <div className="p-6"><ErrorState title="This agent could not load" onRetry={() => void refetch()} /></div>
  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-10 w-1/2" />
        <div className="grid gap-4 lg:grid-cols-[1fr_380px]"><Skeleton className="h-[520px]" /><Skeleton className="h-[520px]" /></div>
      </div>
    )
  }
  if (!data) return <NotFound what="agent" />

  const { agent, progress } = data
  const values = data.indicators.filter((i) => i.type !== 'payment_method' && i.type !== 'organisation').map((i) => i.value)

  return (
    <div className="@container mx-auto flex max-w-[1400px] flex-col gap-4 p-6">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link to="/agents" className="inline-flex h-8 items-center gap-1.5 rounded-md pr-2 text-[13px] text-ink-2 hover:text-ink">
          <ArrowLeft aria-hidden className="size-4" /> Agents
        </Link>
        <h1 className="flex min-w-0 flex-wrap items-baseline gap-x-3 text-xl font-semibold text-ink">
          <span className="mono">{agent.phone}</span>
          <span className="mono text-[14px] font-normal text-ink-3">{agent.id}</span>
        </h1>
        <AgentStatusBadge status={agent.status} />
        <Badge>{SCAM_TYPE_LABEL[agent.scamType]}</Badge>
        {agent.synthetic && <Badge tone="neutral">Sample chat</Badge>}
      </header>
      {agent.note && <p className="-mt-2 text-[13px] text-ink-2">Where it came from: {agent.note}</p>}

      <div className="grid gap-4 @min-[1000px]:grid-cols-[minmax(0,1fr)_380px] @min-[1000px]:items-start">
        <AgentTranscript
          agent={agent}
          messages={data.messages}
          values={values}
          remaining={data.remaining}
          busy={act.simulate.isPending}
          onPause={() => act.pause.mutate(id)}
          onResume={() => act.resume.mutate(id)}
          onStop={() => setConfirmStop(true)}
          onRetry={() => act.retry.mutate(id)}
          onSimulate={() => act.simulate.mutate(id)}
          className="h-[70dvh] min-h-[480px] @min-[1000px]:sticky @min-[1000px]:top-20 @min-[1000px]:h-[calc(100dvh-14rem)]"
        />
        <div className="flex flex-col gap-4">
          <StageSteps messages={data.messages} current={progress.current} />
          <ObjectivesPanel rows={data.checklist} />
          <DataRequestsPanel items={data.requests} />
          <FoundPanel indicators={data.indicators} monitored={data.monitored} links={data.links} onSpawn={(phone) => spawn({ phone, spawnedFrom: agent.id })} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmStop}
        onOpenChange={setConfirmStop}
        title="Stop this agent?"
        description="The bot will stop messaging this number. We’ll keep the chat and what it found, but you can’t restart this agent after that."
        confirmLabel="Stop agent"
        destructive
        onConfirm={() => act.stop.mutate(id)}
      />
    </div>
  )
}
