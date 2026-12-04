import { useState } from 'react'
import { Mail, MessageSquare } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { renderMergeFields, type MergeContext } from '@/lib/merge-fields'
import type { MessageTemplate } from '@/types/comms'

interface Props { template: MessageTemplate; context: MergeContext; onEdit: () => void; onDuplicate: () => void; onDelete: () => void }

export function TemplateCard({ template: t, context, onEdit, onDuplicate, onDelete }: Props) {
  const [confirm, setConfirm] = useState(false)
  const Icon = t.channel === 'text' ? MessageSquare : Mail
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <header className="flex items-center gap-2"><Icon className="size-4 text-brand" aria-label={t.channel} /><h3 className="text-sm font-semibold">{t.name}</h3>
        <span className="ml-auto flex gap-3 text-xs"><button type="button" onClick={onEdit} className="text-brand hover:underline">Edit</button><button type="button" onClick={onDuplicate} className="text-brand hover:underline">Duplicate</button><button type="button" onClick={() => setConfirm(true)} className="text-danger hover:underline">Delete</button></span></header>
      {t.subject && <p className="mt-2 text-xs font-medium">{renderMergeFields(t.subject, context)}</p>}
      <p className="mt-1 whitespace-pre-wrap rounded-lg bg-paper/60 p-2.5 text-[11.5px] text-muted">{renderMergeFields(t.body, context)}</p>
      <Dialog open={confirm} onOpenChange={setConfirm}><DialogContent className="sm:max-w-sm"><DialogTitle>Delete “{t.name}”?</DialogTitle><DialogDescription>It disappears from the Send a Blast buttons.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setConfirm(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={() => { onDelete(); setConfirm(false) }} className="h-9 rounded-lg bg-danger px-4 text-xs font-medium text-white">Delete</button></div></DialogContent></Dialog>
    </article>
  )
}
