import * as T from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'

export const TooltipProvider = T.Provider

export function Tooltip({ content, children, side = 'top' }: { content: ReactNode; children: ReactNode; side?: 'top' | 'bottom' | 'left' | 'right' }) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={6}
          className="z-50 max-w-72 rounded-lg border border-line bg-surface-2 px-3 py-2 text-[12.5px] leading-snug text-ink shadow-panel"
        >
          {content}
          <T.Arrow className="fill-surface-2" />
        </T.Content>
      </T.Portal>
    </T.Root>
  )
}
