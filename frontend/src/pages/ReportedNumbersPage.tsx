import { Bot } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSpawn } from '@/components/agents/SpawnContext'
import { Badge } from '@/components/shared/badges'
import { PageHeader } from '@/components/shared/PageHeader'
import { Panel } from '@/components/shared/Panel'
import { EmptyState, ErrorState, SkeletonRows } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { useStoreQuery } from '@/hooks/useStoreQuery'
import { discoveredNumbers, displayValue } from '@/lib/selectors'

export function ReportedNumbersPage() {
  const spawn = useSpawn()
  const { data, isLoading, isError, refetch } = useStoreQuery(['reported-numbers'], discoveredNumbers)

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 p-6">
      <PageHeader
        title="Reported numbers"
        description="Review suspicious numbers found in reports and conversations, then start an agent investigation."
      />

      <Panel flush>
        {isError ? (
          <ErrorState title="Reported numbers could not load" onRetry={() => void refetch()} />
        ) : isLoading || !data ? (
          <SkeletonRows rows={5} />
        ) : data.length === 0 ? (
          <EmptyState title="No reported numbers yet" description="Numbers flagged in reports and conversations will appear here for review." />
        ) : (
          <ul className="divide-y divide-line/70">
            {data.map((item) => (
              <li key={item.indicator.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
                <span className="mono min-w-44 text-[13.5px] text-ink">{displayValue(item.indicator)}</span>
                <span className="text-[13px] text-ink-2">
                  Found in{' '}
                  {item.foundBy.map((source, index) => (
                    <span key={source.agentId}>
                      {index > 0 && ', '}
                      <Link to={`/agents/${source.agentId}`} className="mono text-info hover:underline">{source.agentId}</Link>
                      {source.messageIndex != null && <span className="text-ink-3"> #{String(source.messageIndex).padStart(2, '0')}</span>}
                    </span>
                  ))}
                </span>
                <Badge className="ml-auto">Unverified</Badge>
                {item.agentId ? (
                  <Link to={`/agents/${item.agentId}`} className="link text-[13px]">View agent {item.agentId}</Link>
                ) : (
                  <Button size="sm" onClick={() => spawn({ phone: item.indicator.value, spawnedFrom: item.foundBy[0]?.agentId })}>
                    <Bot /> Add agent
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
