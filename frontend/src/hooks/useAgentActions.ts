import { useMutation } from '@tanstack/react-query'
import { useToast } from '@/components/ui/toast'
import * as api from '@/lib/api'

const message = (e: unknown) => (e instanceof Error ? e.message : 'Unexpected error.')

export function useAgentActions() {
  const toast = useToast()
  const fail = (title: string) => (e: unknown) => toast.show({ tone: 'warning', title, description: message(e) })

  const pause = useMutation({ mutationFn: api.pauseAgent, onError: fail('Could not pause the agent') })
  const resume = useMutation({ mutationFn: api.resumeAgent, onError: fail('Could not resume the agent') })
  const stop = useMutation({
    mutationFn: api.stopAgent,
    onSuccess: () => toast.show({ tone: 'info', title: 'Agent stopped', description: 'The transcript and findings are kept.' }),
    onError: fail('Could not stop the agent'),
  })
  const retry = useMutation({ mutationFn: api.retryAgent, onError: fail('Could not retry the agent') })
  const simulate = useMutation({
    mutationFn: api.simulateNextReply,
    onSuccess: (r) => r.finished && toast.show({ tone: 'info', title: 'Conversation finished', description: 'The scripted scammer stopped replying.' }),
    onError: fail('No reply was played'),
  })
  return { pause, resume, stop, retry, simulate }
}
