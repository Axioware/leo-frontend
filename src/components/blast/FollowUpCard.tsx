import { useState } from 'react'
import { Repeat } from 'lucide-react'
import { formatDelay } from '@/components/blast/followUpSchema'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { FollowUp } from '@/types/comms'

export function FollowUpCard({ followUp: f, onEdit, onDelete }: { followUp: FollowUp; onEdit: () => void; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <header className="flex items-center gap-2"><Repeat className="size-4 text-brand" aria-hidden /><h3 className="text-sm font-semibold">{f.name}</h3><span className="text-[11px] text-muted">{f.steps.length} step{f.steps.length === 1 ? '' : 's'}</span>{f.stopOnReply && <span className="rounded bg-success/15 px-1.5 py-0.5 text-[9px] text-success">Stops on reply</span>}
        <span className="ml-auto flex gap-3 text-xs"><button type="button" onClick={onEdit} className="text-brand hover:underline">Edit</button><button type="button" onClick={() => setConfirm(true)} className="text-danger hover:underline">Delete</button></span></header>
      <ol className="mt-3 space-y-1.5 border-l border-line pl-3 text-xs">{f.steps.map((s, i) => <li key={s.id}><span className="font-medium">Step {i + 1}</span> <span className="text-muted">{formatDelay(s.delayMinutes)} · {s.channel}</span><p className="line-clamp-1 text-[11px] text-muted">{s.body}</p></li>)}</ol>
      <Dialog open={confirm} onOpenChange={setConfirm}><DialogContent className="sm:max-w-sm"><DialogTitle>Delete “{f.name}”?</DialogTitle><DialogDescription>Blasts already sent are not affected.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setConfirm(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={() => { onDelete(); setConfirm(false) }} className="h-9 rounded-lg bg-danger px-4 text-xs font-medium text-white">Delete</button></div></DialogContent></Dialog>
    </article>
  )
}
