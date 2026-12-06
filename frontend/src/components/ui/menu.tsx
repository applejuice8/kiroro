import * as M from '@radix-ui/react-dropdown-menu'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export const Menu = M.Root
export const MenuTrigger = M.Trigger

export function MenuContent({ children, className, align = 'end' }: { children: ReactNode; className?: string; align?: 'start' | 'end' | 'center' }) {
  return (
    <M.Portal>
      <M.Content
        align={align}
        sideOffset={6}
        className={cn('z-50 min-w-48 rounded-xl border border-line bg-surface-2 p-1.5 shadow-panel', className)}
      >
        {children}
      </M.Content>
    </M.Portal>
  )
}

export function MenuItem({ className, ...props }: ComponentPropsWithoutRef<typeof M.Item>) {
  return (
    <M.Item
      className={cn(
        'flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-ink outline-none select-none data-[disabled]:opacity-40 data-[highlighted]:bg-line/60 [&_svg]:size-4 [&_svg]:text-ink-2',
        className,
      )}
      {...props}
    />
  )
}

export const MenuSeparator = ({ className }: { className?: string }) => (
  <M.Separator className={cn('my-1 h-px bg-line', className)} />
)
export const MenuLabel = ({ children }: { children: ReactNode }) => (
  <M.Label className="px-2.5 py-1.5 text-meta text-ink-3">{children}</M.Label>
)
