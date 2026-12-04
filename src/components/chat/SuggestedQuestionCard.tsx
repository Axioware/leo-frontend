import { Database, Search } from 'lucide-react'

export function SuggestedQuestionCard({ icon, text, onPick }: { icon: 'data' | 'help'; text: string; onPick: (t: string) => void }) {
  const Icon = icon === 'data' ? Database : Search
  return (
    <button type="button" onClick={() => onPick(text)} className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3.5 text-left text-[13px] hover:border-brand/50 hover:bg-ink/5 focus-visible:outline-1 focus-visible:outline-brand">
      <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{text}
    </button>
  )
}
