import { cn } from '@/lib/cn'
import { STAGES, stageLabel } from '@/lib/domain'
import type { StageId } from '@/types'

/**
 * Seven segments, one per scam stage. Filled segments are stages the scammer
 * has used. It shows how far the scam has played out, not how finished the agent is.
 */
export function StageProgress({ reached, current, className }: { reached: StageId[]; current: StageId | null; className?: string }) {
  return (
    <div className={cn('flex min-w-40 flex-col gap-1.5', className)}>
      <div aria-hidden className="flex gap-1">
        {STAGES.map((s) => (
          <span
            key={s.id}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              s.id === current ? 'bg-accent' : reached.includes(s.id) ? 'bg-accent/45' : 'bg-line',
            )}
          />
        ))}
      </div>
      <p className="text-[12.5px] text-ink-2">
        {current ? (
          <>
            <span className="text-ink">{stageLabel(current)}</span>
            <span className="text-ink-3 tnum"> · {reached.length} of {STAGES.length} stages</span>
          </>
        ) : (
          <span className="text-ink-3">No scammer reply yet</span>
        )}
      </p>
      <span className="sr-only">
        Stages seen: {STAGES.filter((s) => reached.includes(s.id)).map((s) => s.label).join(', ') || 'none'}.
      </span>
    </div>
  )
}
