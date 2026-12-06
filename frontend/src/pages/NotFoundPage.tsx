import { Compass } from 'lucide-react'
import { Link, useRouteError } from 'react-router-dom'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { buttonStyles } from '@/components/ui/button'

export function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <div className="p-6">
      <EmptyState
        icon={Compass}
        title={`We could not find that ${what}`}
        description="It may have been removed when demo data was reset, or the link is wrong."
        action={<Link to="/agents" className={buttonStyles({ variant: 'secondary' })}>Back to Agents</Link>}
      />
    </div>
  )
}

export function RouteError() {
  const error = useRouteError()
  return (
    <div className="p-6">
      <ErrorState title="This screen failed to load" description={error instanceof Error ? error.message : 'Unexpected error.'} onRetry={() => window.location.reload()} />
    </div>
  )
}
