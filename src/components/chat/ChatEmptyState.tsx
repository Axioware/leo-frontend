import { Sparkles } from 'lucide-react'
import { SuggestedQuestionCard } from '@/components/chat/SuggestedQuestionCard'
import { suggestedQuestions } from '@/mocks/records/chatAnswers'

export function ChatEmptyState({ onPick }: { onPick: (t: string) => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-y-auto px-4 py-8 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-blue-700 text-white shadow-lg"><Sparkles className="size-7" aria-hidden /></span>
      <h2 className="text-2xl font-semibold">Ask Atlas anything</h2>
      <p className="max-w-lg text-[13px] text-muted">Atlas can read this workspace's CRM data, leads, deals, contracts, calls, and performance, knows how every screen in Atlas works, and answers from your own SOPs. Ask a question to get started.</p>
      <div className="mt-2 grid w-full max-w-2xl gap-3 sm:grid-cols-2">{suggestedQuestions.map((q) => <SuggestedQuestionCard key={q.text} icon={q.icon} text={q.text} onPick={onPick} />)}</div>
    </div>
  )
}
