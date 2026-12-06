import { AlertTriangle, SearchX, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'

export function EmptyState({ icon: Icon = SearchX, title, description, action, className }: { icon?: LucideIcon; title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 px-6 py-12 text-center', className)}>
      <span className="flex size-10 items-center justify-center rounded-full border border-line bg-surface-2 text-ink-2">
        <Icon aria-hidden className="size-5" />
      </span>
      <div className="max-w-sm">
        <p className="text-sm font-medium text-ink">{title}</p>
        {description && <p className="mt-1 text-[13px] text-ink-2">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function ErrorState({ title = 'Something went wrong', description, onRetry, className }: { title?: string; description?: string; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      <span className="flex size-10 items-center justify-center rounded-full border border-danger/40 bg-danger/10 text-danger">
        <AlertTriangle aria-hidden className="size-5" />
      </span>
      <div className="max-w-sm">
        <p className="text-sm font-medium text-ink">{title}</p>
        {description && <p className="mt-1 text-[13px] text-ink-2">{description}</p>}
      </div>
      {onRetry && <Button size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('skeleton', className)} />
}

export function SkeletonRows({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn('flex flex-col gap-3 p-4', className)}>
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-9" />)}
    </div>
  )
}
