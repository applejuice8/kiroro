import * as RG from '@radix-ui/react-radio-group'
import * as CB from '@radix-ui/react-checkbox'
import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function RadioCards<T extends string>({
  value,
  onValueChange,
  options,
  label,
}: {
  value: T
  onValueChange: (v: T) => void
  options: { value: T; title: string; description: string; disabled?: boolean }[]
  label: string
}) {
  return (
    <RG.Root value={value} onValueChange={(v) => onValueChange(v as T)} aria-label={label} className="grid gap-3 sm:grid-cols-2">
      {options.map((o) => (
        <RG.Item
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          className="group flex items-start gap-3 rounded-lg border border-line bg-canvas p-3.5 text-left transition-colors hover:border-ink-3 disabled:opacity-45 data-[state=checked]:border-accent data-[state=checked]:bg-accent/10"
        >
          <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-ink-3 group-data-[state=checked]:border-accent">
            <RG.Indicator className="size-2 rounded-full bg-accent" />
          </span>
          <span>
            <span className="block text-[13.5px] font-medium text-ink">{o.title}</span>
            <span className="mt-0.5 block text-[12.5px] text-ink-2">{o.description}</span>
          </span>
        </RG.Item>
      ))}
    </RG.Root>
  )
}

export function Checkbox({
  checked,
  onCheckedChange,
  id,
  children,
  invalid,
  describedBy,
}: {
  checked: boolean
  onCheckedChange: (v: boolean) => void
  id: string
  children: ReactNode
  invalid?: boolean
  describedBy?: string
}) {
  return (
    <div className="flex items-start gap-3">
      <CB.Root
        id={id}
        checked={checked}
        onCheckedChange={(v) => onCheckedChange(v === true)}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        className={cn(
          'mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded border border-ink-3 bg-canvas transition-colors hover:border-ink-2 data-[state=checked]:border-accent data-[state=checked]:bg-accent',
          invalid && 'border-danger',
        )}
      >
        <CB.Indicator>
          <Check className="size-3.5 text-canvas" strokeWidth={3} />
        </CB.Indicator>
      </CB.Root>
      <label htmlFor={id} className="text-[13px] text-ink">
        {children}
      </label>
    </div>
  )
}
