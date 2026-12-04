import { useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

export const STOP = 'Text STOP to opt out.'

export function OpenersDialog({ openers, onSave, onClose }: { openers: string[]; onSave: (o: string[]) => void; onClose: () => void }) {
  const [list, setList] = useState(openers)
  const bad = list.some((o) => !o.trim().endsWith(STOP))
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="sm:max-w-xl"><DialogTitle>Opening messages</DialogTitle>
        <div className="max-h-[60vh] space-y-2 overflow-y-auto">{list.map((o, i) => <label key={i} className="block text-xs"><textarea aria-label={`Opener ${i + 1}`} rows={2} value={o} onChange={(e) => setList(list.map((x, j) => (j === i ? e.target.value : x)))} className="w-full rounded-lg border border-line bg-paper p-2" /><span className="flex justify-between"><span className={o.trim().endsWith(STOP) ? 'text-muted-2' : 'text-danger'}>{o.trim().endsWith(STOP) ? 'Includes opt-out' : `Must end with “${STOP}”`}</span><button type="button" onClick={() => setList(list.filter((_, j) => j !== i))} className="text-danger hover:underline">Remove</button></span></label>)}</div>
        <div className="flex justify-between text-xs"><button type="button" onClick={() => setList([...list, `Hi {first_name}, this is {company}. ${STOP}`])} className="h-9 rounded-lg border border-line px-3">Add opener</button><button type="button" disabled={bad || list.length === 0} onClick={() => onSave(list)} className="h-9 rounded-lg bg-brand-strong px-4 text-white disabled:opacity-40">Done</button></div>
      </DialogContent>
    </Dialog>
  )
}
