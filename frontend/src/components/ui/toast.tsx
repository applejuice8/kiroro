import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, Network, TriangleAlert, X } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Tone = 'success' | 'info' | 'warning' | 'discovery'
interface ToastItem {
  id: number
  tone: Tone
  title: string
  description?: string
  action?: { label: string; to: string }
}

interface ToastApi {
  show: (t: Omit<ToastItem, 'id'>) => void
}

const Ctx = createContext<ToastApi | null>(null)

export function useToast(): ToastApi {
  const c = useContext(Ctx)
  if (!c) throw new Error('useToast must be used inside ToastProvider')
  return c
}

const ICON = { success: CheckCircle2, info: Info, warning: TriangleAlert, discovery: Network } as const
const TONE = {
  success: 'text-accent',
  info: 'text-info',
  warning: 'text-warn',
  discovery: 'text-violet',
} as const

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)

  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), [])
  const show = useCallback(
    (t: Omit<ToastItem, 'id'>) => {
      const id = ++seq.current
      setItems((l) => [...l.slice(-3), { ...t, id }])
      setTimeout(() => dismiss(id), t.tone === 'discovery' ? 9000 : 5000)
    },
    [dismiss],
  )
  const api = useMemo(() => ({ show }), [show])

  return (
    <Ctx.Provider value={api}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        className="no-print pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2"
      >
        <AnimatePresence initial={false}>
          {items.map((t) => {
            const Icon = ICON[t.tone]
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto flex items-start gap-3 rounded-xl border border-line bg-surface-2 p-3.5 shadow-panel"
              >
                <Icon aria-hidden className={`mt-0.5 size-4 shrink-0 ${TONE[t.tone]}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium text-ink">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-[12.5px] text-ink-2">{t.description}</p>}
                  {t.action && (
                    <Link to={t.action.to} onClick={() => dismiss(t.id)} className="link mt-1.5 inline-block text-[12.5px]">
                      {t.action.label}
                    </Link>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => dismiss(t.id)}
                  className="-m-1 rounded-md p-1 text-ink-3 hover:bg-line/50 hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}
