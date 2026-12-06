import { FastForward, FolderOpen, MoreHorizontal, Pause, Play, RotateCw, Square } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { StageProgress } from '@/components/agents/StageProgress'
import { AgentStatusBadge } from '@/components/shared/badges'
import { Button } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/menu'
import { useAgentActions } from '@/hooks/useAgentActions'
import type { AgentProgress } from '@/lib/selectors'
import { SCAM_TYPE_LABEL, timeAgo } from '@/lib/domain'
import type { Agent } from '@/types'

export interface AgentRow {
  agent: Agent
  progress: AgentProgress
}

export function AgentTable({ rows, onStop }: { rows: AgentRow[]; onStop: (id: string) => void }) {
  const nav = useNavigate()
  const act = useAgentActions()
  const th = 'h-10 px-4 text-left text-meta font-medium whitespace-nowrap text-ink-3'

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[920px] border-collapse text-[13.5px]">
        <caption className="sr-only">Agents and their progress</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={th}>Agent</th>
            <th scope="col" className={th}>Target number</th>
            <th scope="col" className={th}>Scam type</th>
            <th scope="col" className={th}>Status</th>
            <th scope="col" className={th}>Scam stage</th>
            <th scope="col" className={`${th} text-right`}>Intel</th>
            <th scope="col" className={th}>Last activity</th>
            <th scope="col" className="w-12"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ agent: a, progress: p }) => (
            <tr
              key={a.id}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('a,button,[role=menuitem]')) return
                nav(`/agents/${a.id}`)
              }}
              className="cursor-pointer border-b border-line/70 transition-colors duration-150 last:border-0 hover:bg-surface-2/70"
            >
              <td className="h-[68px] px-4">
                <Link to={`/agents/${a.id}`} className="mono font-medium text-ink hover:text-accent">{a.id}</Link>
                <p className="text-meta text-ink-3">Persona {a.persona.name}</p>
              </td>
              <td className="mono px-4 whitespace-nowrap text-ink">{a.phone}</td>
              <td className="px-4 text-ink-2">{SCAM_TYPE_LABEL[a.scamType]}</td>
              <td className="px-4">
                <AgentStatusBadge status={a.status} />
                {a.status === 'failed' && a.failureReason && <p className="mt-1 max-w-48 text-meta text-danger">{a.failureReason}</p>}
              </td>
              <td className="px-4">
                <StageProgress reached={p.reached} current={p.current} />
              </td>
              <td className="px-4 text-right whitespace-nowrap text-ink-2 tnum">{p.intelDone} of {p.intelTotal}</td>
              <td className="px-4 whitespace-nowrap text-ink-3">
                <time dateTime={a.updatedAt} title={new Date(a.updatedAt).toLocaleString()}>{timeAgo(a.updatedAt)}</time>
              </td>
              <td className="px-2">
                <Menu>
                  <MenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${a.id}`}><MoreHorizontal /></Button>
                  </MenuTrigger>
                  <MenuContent>
                    <MenuItem onSelect={() => nav(`/agents/${a.id}`)}><FolderOpen /> Open</MenuItem>
                    {a.status === 'engaging' && <MenuItem onSelect={() => act.pause.mutate(a.id)}><Pause /> Pause</MenuItem>}
                    {a.status === 'paused' && <MenuItem onSelect={() => act.resume.mutate(a.id)}><Play /> Resume</MenuItem>}
                    {a.status === 'failed' && <MenuItem onSelect={() => act.retry.mutate(a.id)}><RotateCw /> Retry</MenuItem>}
                    {a.status === 'engaging' && (
                      <MenuItem onSelect={() => act.simulate.mutate(a.id)}><FastForward /> Play next reply (demo)</MenuItem>
                    )}
                    {['engaging', 'paused', 'queued', 'contacting'].includes(a.status) && (
                      <>
                        <MenuSeparator />
                        <MenuItem onSelect={() => onStop(a.id)}><Square /> Stop agent</MenuItem>
                      </>
                    )}
                  </MenuContent>
                </Menu>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
