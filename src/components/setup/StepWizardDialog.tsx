import { useEffect, useState } from 'react'
import { Play } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { groupById } from '@/components/setup/setupSelectors'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useSetupStore } from '@/stores/setup.store'
import { useUiStore } from '@/stores/ui.store'
import type { SetupStep } from '@/types/admin'
import { cn } from '@/lib/utils'

/** One thing at a time. Next marks a step done locally; Save for later parks it. */
export function StepWizardDialog({ open, onOpenChange, queue }: { open: boolean; onOpenChange: (o: boolean) => void; queue: SetupStep[] }) {
  const navigate = useNavigate()
  const { complete, save } = useSetupStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [i, setI] = useState(0)
  const [video, setVideo] = useState(false)
  useEffect(() => { if (open) setI(0) }, [open])
  const step = queue[i]
  if (!step) return null
  const last = i === queue.length - 1
  const advance = () => { if (last) { onOpenChange(false); toast('Simulated: setup progress saved locally.') } else setI(i + 1) }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-sm:h-screen max-sm:max-w-none sm:max-w-lg">
        <p className="text-eyebrow">{groupById(step.group)?.title}</p><DialogTitle>{step.title}</DialogTitle><DialogDescription>{step.description}</DialogDescription>
        <div className="flex items-center gap-1" aria-label={`Step ${i + 1} of ${queue.length}`}>{queue.map((q, k) => <span key={q.id} className={cn('h-1.5 flex-1 rounded-full', k < i ? 'bg-success' : k === i ? 'bg-brand' : 'bg-ink/10')} />)}</div>
        <p className="text-xs text-muted">Most answers are already filled in. Press Next to keep them.</p>
        <div className="flex flex-wrap gap-3 text-xs"><button type="button" onClick={() => setVideo(true)} className="inline-flex items-center gap-1.5 text-brand hover:underline"><Play className="size-3.5" aria-hidden />Watch a short video</button><button type="button" onClick={() => { onOpenChange(false); navigate(step.to) }} className="text-brand hover:underline">Open in Settings</button></div>
        {video && <div className="flex aspect-video items-center justify-center rounded-xl border border-line bg-paper text-xs text-muted">Placeholder video (none in the demo)</div>}
        <div className="flex justify-between gap-2">
          <button type="button" disabled={i === 0} onClick={() => setI(i - 1)} className="h-9 rounded-lg border border-line px-4 text-xs disabled:opacity-40">Back</button>
          <span className="flex gap-2"><button type="button" onClick={() => { save(step.id); advance() }} className="h-9 rounded-lg border border-line px-4 text-xs">Save for later</button><button type="button" onClick={() => { complete(step.id); advance() }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">{last ? 'Finish' : 'Next'}</button></span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
