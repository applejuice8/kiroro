import { BookOpenText, Bot, ListChecks, Plus, RotateCcw, MoreVertical } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { SpawnAgentDialog } from '@/components/agents/SpawnAgentDialog'
import { SpawnContext, type SpawnOptions } from '@/components/agents/SpawnContext'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu'
import { useToast } from '@/components/ui/toast'
import * as api from '@/lib/api'
import { cn } from '@/lib/cn'
import { DEMO_NOTICE } from '@/lib/domain'
import { getState, onSharedFound } from '@/lib/store'
import { displayValue } from '@/lib/selectors'

const TABS = [
  { to: '/agents', label: 'Agents', icon: Bot },
  { to: '/reported-numbers', label: 'Reported numbers', icon: ListChecks },
  { to: '/knowledge', label: 'Knowledge', icon: BookOpenText },
]

export function AppShell() {
  const nav = useNavigate()
  const toast = useToast()
  const [spawn, setSpawn] = useState<{ open: boolean } & SpawnOptions>({ open: false })
  const [confirmReset, setConfirmReset] = useState(false)

  const open = useCallback((opts: SpawnOptions = {}) => setSpawn({ open: true, ...opts }), [])

  useEffect(
    () =>
      onSharedFound((n) => {
        const ind = getState().indicators.find((i) => i.id === n.indicatorId)
        toast.show({
          tone: 'discovery',
          title: `Shared indicator: ${n.agentIds.join(' ↔ ')}`,
          description: `${ind ? displayValue(ind) : 'An indicator'} appears in more than one agent's conversation. Treat it as a lead.`,
          action: { label: 'See it in Knowledge', to: '/knowledge' },
        })
      }),
    [toast],
  )

  const ctx = useMemo(() => open, [open])

  return (
    <SpawnContext.Provider value={ctx}>
      <div className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[70] focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-canvas">
          Skip to content
        </a>

        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-line bg-sidebar px-4 md:gap-8 md:px-6">
          <Link to="/agents" aria-label="Scamilton home" className="flex items-center gap-2.5">
            <Logo />
            <span className="text-[15px] font-semibold tracking-[0.04em] text-ink max-sm:hidden">Scamilton</span>
          </Link>

          <nav aria-label="Main" className="flex h-full flex-1 items-stretch gap-1">
            {TABS.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={({ isActive }) =>
                  cn(
                    'relative flex items-center gap-2 px-3 text-[14px] font-medium transition-colors md:px-4',
                    isActive ? 'text-ink' : 'text-ink-2 hover:text-ink',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <t.icon aria-hidden className={cn('size-4', isActive ? 'text-accent' : 'text-ink-3')} />
                    {t.label}
                    {isActive && <span aria-hidden className="absolute inset-x-2 bottom-0 h-0.5 bg-accent" />}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <Button variant="primary" onClick={() => open()} aria-label="Spawn agent" className="max-sm:size-10 max-sm:px-0">
            <Plus /> <span className="max-sm:hidden">Spawn agent</span>
          </Button>
          <Menu>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Demo controls"><MoreVertical /></Button>
            </MenuTrigger>
            <MenuContent>
              <MenuItem onSelect={() => setConfirmReset(true)}>
                <RotateCcw /> Reset demo data
              </MenuItem>
            </MenuContent>
          </Menu>
        </header>

        <p className="border-b border-line bg-info/[0.06] px-4 py-2 text-center text-[12.5px] text-ink-2 md:px-6">{DEMO_NOTICE}</p>

        <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          <Outlet />
        </main>
      </div>

      <SpawnAgentDialog
        open={spawn.open}
        onOpenChange={(o) => setSpawn((s) => ({ ...s, open: o }))}
        initialPhone={spawn.phone}
        spawnedFrom={spawn.spawnedFrom}
      />

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset demo data?"
        description="Agents you spawned and everything they collected will be deleted from this browser. The demo agents return to their starting state."
        confirmLabel="Reset demo data"
        destructive
        onConfirm={() => {
          void api.resetDemo().then(() => {
            toast.show({ tone: 'success', title: 'Demo data reset' })
            nav('/agents')
          })
        }}
      />
    </SpawnContext.Provider>
  )
}


function Logo() {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className="size-8 shrink-0">
      <rect width="32" height="32" rx="8" fill="#111c2b" stroke="#263449" />
      <path d="M9 22L23 10M9 22l14 1" stroke="#91A0B4" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="9" cy="22" r="3" fill="#8B7CFF" />
      <circle cx="23" cy="10" r="3" fill="#00D6A0" />
      <circle cx="23" cy="23" r="2" fill="#55A6FF" />
    </svg>
  )
}
