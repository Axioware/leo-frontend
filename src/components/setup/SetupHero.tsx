import { Sparkles } from 'lucide-react'
import { Card } from '@/components/ui-shared/Card'

export function SetupHero({ done, total, saved, onContinue }: { done: number; total: number; saved: number; onContinue: () => void }) {
  return (
    <Card className="flex flex-wrap items-center gap-4 bg-gradient-to-br from-brand-strong/20 to-transparent">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-strong text-white"><Sparkles className="size-6" aria-hidden /></span>
      <div className="min-w-0 flex-1"><h2 className="text-base font-semibold">Pick up where you left off</h2>
        <p className="mt-1 text-xs text-muted">Setup asks one thing at a time, with a short video for each section. Most answers are already filled in, so Next keeps them, and anything you save for later waits here.</p>
        <p className="mt-2 text-xs"><b>{done} of {total} steps done</b> · {saved} saved for later</p></div>
      <button type="button" onClick={onContinue} className="h-10 rounded-lg bg-brand-strong px-5 text-sm font-semibold text-white">Continue setup</button>
    </Card>
  )
}
