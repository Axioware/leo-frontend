import { useState } from 'react'
import { ListPlus, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { ListEditorDialog } from '@/components/dialer/ListEditorDialog'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { pipelines } from '@/mocks/crm/pipelines'
import { useDialerStore } from '@/stores/dialer.store'
import type { DialerList } from '@/types/comms'

export function DialerListsTab({ onDial }: { onDial: (id: string | null) => void }) {
  const lists = useDialerStore((s) => s.lists)
  const { deleteList } = useDialerStore.getState()
  const [editor, setEditor] = useState<{ open: boolean; list: DialerList | null }>({ open: false, list: null })
  const [confirm, setConfirm] = useState<DialerList | null>(null)
  return (
    <div className="mx-auto max-w-[900px]">
      {lists.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line p-10 text-center">
          <ListPlus className="size-8 text-muted-2" aria-hidden />
          <p className="max-w-sm text-sm">No lists yet. A list is a board's stages and filters, saved with how to call them.</p>
          <div className="flex gap-2"><button type="button" onClick={() => onDial(null)} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">New list</button><button type="button" onClick={() => onDial(null)} className="h-9 rounded-lg border border-line px-4 text-xs hover:bg-ink/10">Dial a board without saving</button></div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-left text-[11.5px]"><thead className="bg-thead-bg"><tr>{['Name', 'Board', 'Stages', 'Filters', 'Order', 'Last used', ''].map((h) => <th key={h} scope="col" className="text-thead p-2">{h}</th>)}</tr></thead>
            <tbody>{lists.map((l) => (
              <tr key={l.id} className="border-t border-line"><td className="p-2 font-medium">{l.name}</td><td className="p-2">{pipelines.find((p) => p.id === l.board)?.name}</td><td className="p-2">{l.stages.length}</td><td className="p-2 text-muted">{l.tags.length ? l.tags.join(', ') : '—'}</td><td className="p-2 capitalize">{l.order}</td><td className="p-2 text-muted">{l.lastUsed ? format(l.lastUsed, 'MMM d') : 'Never'}</td>
                <td className="flex gap-3 p-2"><button type="button" onClick={() => onDial(l.id)} className="text-brand hover:underline">Dial</button><button type="button" onClick={() => setEditor({ open: true, list: l })} className="text-brand hover:underline">Edit</button><button type="button" aria-label={`Delete ${l.name}`} onClick={() => setConfirm(l)} className="text-muted-2 hover:text-danger"><Trash2 className="size-3.5" /></button></td></tr>
            ))}</tbody></table>
        </div>
      )}
      <ListEditorDialog open={editor.open} onOpenChange={(o) => setEditor((e) => ({ ...e, open: o }))} editing={editor.list} />
      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}><DialogContent className="sm:max-w-sm"><DialogTitle>Delete “{confirm?.name}”?</DialogTitle><DialogDescription>This removes the saved list. Leads are not affected.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setConfirm(null)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={() => { if (confirm) deleteList(confirm.id); setConfirm(null) }} className="h-9 rounded-lg bg-danger px-4 text-xs font-medium text-white">Delete</button></div></DialogContent></Dialog>
    </div>
  )
}
