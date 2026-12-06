import { useMutation } from '@tanstack/react-query'
import { Bot, Send } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/choice'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Field, Input, Select, Textarea } from '@/components/ui/fields'
import { useToast } from '@/components/ui/toast'
import * as api from '@/lib/api'
import { PERSONAS, validatePhone } from '@/lib/domain'
import type { PersonaId } from '@/types'

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  initialPhone?: string
  spawnedFrom?: string
}

export function SpawnAgentDialog({ open, onOpenChange, initialPhone = '', spawnedFrom }: Props) {
  // The form remounts each time the dialog opens, so it always starts clean.
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <SpawnForm key={`${initialPhone}-${spawnedFrom}`} initialPhone={initialPhone} spawnedFrom={spawnedFrom} onClose={() => onOpenChange(false)} />}
    </Dialog>
  )
}

function SpawnForm({ initialPhone, spawnedFrom, onClose }: { initialPhone: string; spawnedFrom?: string; onClose: () => void }) {
  const id = useId()
  const nav = useNavigate()
  const toast = useToast()
  const [phone, setPhone] = useState(initialPhone)
  const [persona, setPersona] = useState<PersonaId | 'auto'>('auto')
  const [note, setNote] = useState(spawnedFrom ? `Handed over by ${spawnedFrom}.` : '')
  const [confirm, setConfirm] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const phoneError = validatePhone(phone)
  const confirmError = !confirm ? 'Confirm this number before spawning the agent.' : null

  const spawn = useMutation({
    mutationFn: () => api.spawnAgent({ phone, persona, note, spawnedFrom }),
    onSuccess: (agent) => {
      toast.show({ tone: 'success', title: `${agent.id} spawned`, description: `Bot @${agent.botHandle} is contacting ${agent.phone}.` })
      onClose()
      nav(`/agents/${agent.id}`)
    },
  })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (phoneError || confirmError) return
    spawn.mutate()
  }

  const serverError = spawn.error instanceof Error ? spawn.error.message : null

  return (
    <DialogContent title="Spawn agent" description="One agent talks to one suspicious number on Telegram and records how the scam unfolds.">
      <form noValidate onSubmit={onSubmit} className="flex flex-col">
        <div className="flex flex-col gap-4 px-5 py-4">
          <Field label="Suspicious phone number" htmlFor={`${id}-phone`} hint="Include the country code, for example +60 12-555 0100." error={(submitted && phoneError) || serverError}>
            <Input
              id={`${id}-phone`}
              className="mono"
              inputMode="tel"
              autoComplete="off"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value)
                spawn.reset()
              }}
              aria-invalid={(submitted && !!phoneError) || !!serverError}
              aria-describedby={`${id}-phone-error ${id}-phone-hint`}
              placeholder="+60 12-555 0100"
              autoFocus
            />
          </Field>

          <Field label="Persona the bot plays" htmlFor={`${id}-persona`} hint={persona === 'auto' ? 'The agent picks a persona that fits the scam.' : PERSONAS[persona].description}>
            <Select id={`${id}-persona`} className="w-full" value={persona} onChange={(e) => setPersona(e.target.value as PersonaId | 'auto')}>
              <option value="auto">Choose for me</option>
              {Object.values(PERSONAS).map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </Select>
          </Field>

          <Field label="Where did this number come from?" htmlFor={`${id}-note`} hint="Optional. Helps the next analyst understand why it was flagged.">
            <Textarea id={`${id}-note`} className="min-h-20" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>

          <div className="flex flex-col gap-2">
            <Checkbox id={`${id}-confirm`} checked={confirm} onCheckedChange={setConfirm} invalid={submitted && !!confirmError} describedBy={`${id}-confirm-error`}>
              This number was reported as suspicious. I understand the bot will message it from Telegram.
            </Checkbox>
            {submitted && confirmError && <p id={`${id}-confirm-error`} role="alert" className="text-meta text-danger">{confirmError}</p>}
            <p className="text-meta text-ink-3">Bots only reply to this number. They never threaten, harass or share real personal data.</p>
          </div>
        </div>

        <footer className="flex justify-end gap-2 border-t border-line px-5 py-4">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={spawn.isPending}>
            {spawn.isPending ? <Send /> : <Bot />} {spawn.isPending ? 'Spawning' : 'Spawn agent'}
          </Button>
        </footer>
      </form>
    </DialogContent>
  )
}
