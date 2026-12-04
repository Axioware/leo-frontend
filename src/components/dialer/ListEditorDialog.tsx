import { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { pipelines } from '@/mocks/crm/pipelines'
import { useDialerStore } from '@/stores/dialer.store'
import type { DialerList } from '@/types/comms'

interface Props { open: boolean; onOpenChange: (o: boolean) => void; editing?: DialerList | null }

/** Saves the current "What to call" selection as a list, or renames an existing list. */
export function ListEditorDialog({ open, onOpenChange, editing }: Props) {
  const config = useDialerStore((s) => s.config)
  const { saveList, updateList } = useDialerStore.getState()
  const [name, setName] = useState('')
  useEffect(() => { if (open) setName(editing?.name ?? '') }, [open, editing])
  const board = pipelines.find((p) => p.id === (editing?.board ?? config.board))?.name ?? '—'
  const stages = editing?.stages ?? config.stages
  const summary = `${board} · ${stages.length} stage${stages.length === 1 ? '' : 's'}${config.tags.length ? ` · ${config.tags.length} tag filter` : ''}`
  const save = () => {
    if (editing) updateList(editing.id, { name: name.trim() })
    else saveList(name.trim(), summary)
    onOpenChange(false)
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogTitle>{editing ? 'Edit list' : 'Save as new list'}</DialogTitle>
        <DialogDescription>A list is a board's stages and filters, saved with how to call them.</DialogDescription>
        <input aria-label="List name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Warm leads, daytime" className="h-9 rounded-lg border border-line bg-paper px-3 text-xs" />
        <p className="text-[11px] text-muted">{editing?.summary ?? summary}</p>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => onOpenChange(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button>
          <button type="button" disabled={!name.trim()} onClick={save} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Save list</button></div>
      </DialogContent>
    </Dialog>
  )
}
