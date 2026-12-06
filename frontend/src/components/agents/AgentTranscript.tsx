import { Bot, FastForward, Loader2, Pause, Play, RotateCw, Square, UserRound } from 'lucide-react'
import { Fragment, useEffect, useRef } from 'react'
import { Badge } from '@/components/shared/badges'
import { Panel } from '@/components/shared/Panel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/cn'
import { DATA_LABEL, DATA_SEVERITY, formatTime, pad2, stageLabel } from '@/lib/domain'
import type { Agent, Message } from '@/types'

function highlight(text: string, values: string[]) {
  if (!values.length) return text
  const escaped = [...values].sort((a, b) => b.length - a.length).map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return text.split(new RegExp(`(${escaped.join('|')})`, 'gi')).map((part, i) =>
    values.some((v) => v.toLowerCase() === part.toLowerCase()) ? (
      <span key={i} className="mono rounded bg-accent/10 px-1 text-accent" title="Extracted indicator">{part}</span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}

function Bubble({ m, persona, values }: { m: Message; persona: string; values: string[] }) {
  if (m.role === 'system') {
    return (
      <li className="flex items-center justify-center gap-3 py-1 text-meta text-ink-3">
        <span aria-hidden className="h-px flex-1 bg-line" />
        <span>{m.text} · <time dateTime={m.createdAt}>{formatTime(m.createdAt)}</time></span>
        <span aria-hidden className="h-px flex-1 bg-line" />
      </li>
    )
  }
  const scammer = m.role === 'scammer'
  return (
    <li className={cn('flex flex-col gap-2 rounded-lg border p-3.5', scammer ? 'mr-10 border-line bg-surface-2' : 'ml-10 border-accent/25 bg-accent/[0.07]')}>
      <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.06em] uppercase">
        {scammer ? <UserRound aria-hidden className="size-3.5 text-ink-2" /> : <Bot aria-hidden className="size-3.5 text-accent" />}
        <span className={scammer ? 'text-ink-2' : 'text-accent'}>{scammer ? 'Suspected scammer' : `Agent · ${persona}`}</span>
        {!scammer && <span className="rounded border border-accent/30 px-1.5 py-px text-[10.5px] font-medium tracking-normal text-accent normal-case">Telegram bot</span>}
        <span className="ml-auto flex items-center gap-2 font-normal tracking-normal text-ink-3 normal-case">
          <span className="mono">#{pad2(m.index)}</span>
          <time dateTime={m.createdAt}>{formatTime(m.createdAt)}</time>
        </span>
      </div>
      <p className="text-[14px] leading-relaxed text-ink break-words">{scammer ? highlight(m.text, values) : m.text}</p>
      {scammer && (m.stage || m.requests?.length) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {m.stage && <Badge tone="violet">{stageLabel(m.stage)}{m.pattern ? `: ${m.pattern}` : ''}</Badge>}
          {m.requests?.map((r) => (
            <span key={r} className="inline-flex">
              <Badge tone={DATA_SEVERITY[r] === 'high' ? 'danger' : 'warn'}>Asks for {DATA_LABEL[r].toLowerCase()}</Badge>
            </span>
          ))}
        </div>
      )}
    </li>
  )
}

interface Props {
  agent: Agent
  messages: Message[]
  values: string[]
  remaining: number
  busy: boolean
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onRetry: () => void
  onSimulate: () => void
  className?: string
}

export function AgentTranscript({ agent, messages, values, remaining, busy, onPause, onResume, onStop, onRetry, onSimulate, className }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const last = messages[messages.length - 1]?.id
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' })
  }, [last])

  const s = agent.status
  const live = s === 'engaging' || s === 'paused'
  const hint =
    s === 'engaging' ? 'The agent answers on its own. Analysts cannot send messages from here.'
    : s === 'paused' ? 'Paused. The bot will not reply until you resume it.'
    : s === 'queued' || s === 'contacting' ? 'The bot is starting. The first message goes out in a moment.'
    : s === 'failed' ? (agent.failureReason ?? 'The agent failed.')
    : s === 'completed' ? 'Finished. The scammer stopped replying.'
    : 'Stopped by an analyst. The transcript is read-only.'

  return (
    <Panel
      title="Telegram conversation"
      flush
      className={className}
      bodyClassName="flex min-h-0 flex-col"
      action={<span className="mono text-[12.5px] text-ink-2">@{agent.botHandle} ↔ {agent.phone}</span>}
    >
      <p className="border-b border-line px-4 py-2 text-[12.5px] text-ink-2">
        Persona <b className="font-medium text-ink">{agent.persona.name}</b>. {agent.persona.description}
      </p>
      <div ref={scroller} tabIndex={0} role="log" aria-label="Conversation transcript" aria-live="polite" className="min-h-0 flex-1 overflow-y-auto p-4">
        <ol className="flex flex-col gap-3">
          {messages.map((m) => <Bubble key={m.id} m={m} persona={agent.persona.name} values={values} />)}
        </ol>
        {(s === 'queued' || s === 'contacting' || busy) && (
          <p role="status" className="mt-3 flex items-center gap-2 px-1 text-[12.5px] text-ink-3">
            <Loader2 aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" />
            {busy ? 'Waiting for the scammer to reply' : s === 'queued' ? 'Queued' : 'Opening the chat'}
          </p>
        )}
      </div>

      <div className="border-t border-line p-3">
        <div className="flex flex-wrap items-center gap-2">
          {s === 'paused' ? (
            <Button onClick={onResume}><Play /> Resume</Button>
          ) : (
            <Button disabled={s !== 'engaging'} onClick={onPause}><Pause /> Pause</Button>
          )}
          <Button variant="danger" disabled={!['engaging', 'paused', 'queued', 'contacting'].includes(s)} onClick={onStop}><Square /> Stop agent</Button>
          {s === 'failed' && <Button onClick={onRetry}><RotateCw /> Retry</Button>}
          {agent.synthetic && (
            <Button className="ml-auto" disabled={s !== 'engaging' || busy || remaining === 0} onClick={onSimulate}>
              <FastForward /> Play next scammer reply <Badge className="ml-1">Demo</Badge>
            </Button>
          )}
        </div>
        <p className="mt-2 text-meta text-ink-3">{live && remaining === 0 && s === 'engaging' ? 'The scripted scammer has no further replies.' : hint}</p>
      </div>
    </Panel>
  )
}

