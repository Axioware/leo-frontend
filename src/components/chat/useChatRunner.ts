import { useCallback, useEffect, useRef, useState } from 'react'
import { buildChatContext } from '@/lib/chat-context'
import { answerFor } from '@/mocks/records/chatAnswers'
import { useChatStore } from '@/stores/chat.store'

export interface StreamState { phase: 'typing' | 'streaming'; text: string; sopId?: string }

/** Simulated assistant: typing indicator, then a word-by-word stream. Timers are cleared on unmount and on Stop. */
export function useChatRunner() {
  const [stream, setStream] = useState<StreamState | null>(null)
  const timers = useRef<number[]>([])
  const streamRef = useRef<StreamState | null>(null)
  const set = useCallback((v: StreamState | null) => { streamRef.current = v; setStream(v) }, [])
  const clear = () => { timers.current.forEach((t) => { window.clearTimeout(t); window.clearInterval(t) }); timers.current = [] }
  useEffect(() => clear, [])

  const commit = useCallback((text: string, sopId?: string) => {
    useChatStore.getState().addMessage({ role: 'assistant', text, sopId })
    set(null)
  }, [set])

  const send = useCallback((question: string) => {
    useChatStore.getState().addMessage({ role: 'user', text: question })
    const answer = answerFor(question, buildChatContext())
    set({ phase: 'typing', text: '' })
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    timers.current.push(window.setTimeout(() => {
      if (reduce) { commit(answer.text, answer.sopId); return }
      const words = answer.text.split(/(\s+)/)
      let i = 0
      set({ phase: 'streaming', text: '', sopId: answer.sopId })
      const iv = window.setInterval(() => {
        i += 2
        if (i >= words.length) { window.clearInterval(iv); commit(answer.text, answer.sopId); return }
        set({ phase: 'streaming', text: words.slice(0, i).join(''), sopId: answer.sopId })
      }, 40)
      timers.current.push(iv)
    }, 1200))
  }, [commit, set])

  const stop = useCallback(() => {
    clear()
    const s = streamRef.current
    if (s && s.text.trim()) commit(`${s.text} …`, s.sopId)
    else set(null)
  }, [commit, set])

  return { stream, send, stop, busy: !!stream }
}
