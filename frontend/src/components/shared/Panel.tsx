import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Panel({
  title,
  action,
  children,
  className,
  bodyClassName,
  as: As = 'section',
  id,
  flush,
  titleId,
}: {
  title?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
  as?: 'section' | 'div' | 'aside'
  id?: string
  flush?: boolean
  titleId?: string
}) {
  return (
    <As
      id={id}
      aria-labelledby={title && titleId ? titleId : undefined}
      className={cn('flex min-w-0 flex-col rounded-card border border-line bg-surface-1', className)}
    >
      {(title || action) && (
        <header className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          {title && (
            <h2 id={titleId} className="text-sm font-semibold text-ink">
              {title}
            </h2>
          )}
          {action}
        </header>
      )}
      <div className={cn(!flush && 'p-4', 'min-h-0 flex-1', bodyClassName)}>{children}</div>
    </As>
  )
}

export function SubHeading({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <h3 id={id} className={cn('text-[13px] font-semibold text-ink', className)}>
      {children}
    </h3>
  )
}

export function Meta({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('text-meta text-ink-3', className)}>{children}</span>
}

export function Mono({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('mono text-[12.5px]', className)}>{children}</span>
}

export function DefList({ items, className }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-[13px]', className)}>
      {items.map((i) => (
        <div key={i.label} className="contents">
          <dt className="text-ink-3">{i.label}</dt>
          <dd className="min-w-0 text-right text-ink break-words">{i.value}</dd>
        </div>
      ))}
    </dl>
  )
}
