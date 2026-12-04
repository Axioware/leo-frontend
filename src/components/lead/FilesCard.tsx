import { useRef, useState } from 'react'
import { format } from 'date-fns'
import { FileText, FolderOpen, Link2 } from 'lucide-react'
import { CollapsibleCard, linkBtn } from '@/components/lead/CollapsibleCard'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { leadFullAddress } from '@/lib/crm'
import { formatMoney } from '@/lib/format'
import { docTemplates } from '@/mocks/crm/templates'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'
import type { Lead } from '@/types/crm'

const inp = 'h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs'
const Btns = ({ onCancel, onOk, ok, disabled }: { onCancel: () => void; onOk: () => void; ok: string; disabled?: boolean }) => (
  <div className="flex justify-end gap-2"><button type="button" onClick={onCancel} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" disabled={disabled} onClick={onOk} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">{ok}</button></div>
)

export function FilesCard({ lead }: { lead: Lead }) {
  const addFile = useCrmStore((s) => s.addFile)
  const addContractDoc = useCrmStore((s) => s.addContractDoc)
  const toast = useUiStore((s) => s.showToast)
  const picker = useRef<HTMLInputElement>(null)
  const [dlg, setDlg] = useState<null | 'link' | 'expand' | 'generate' | 'external'>(null)
  const [link, setLink] = useState('')
  const [tpl, setTpl] = useState(docTemplates[0].id)
  const [ext, setExt] = useState({ name: '', date: '', amount: '', file: '' })
  const merge = { Seller: lead.name, Property: leadFullAddress(lead), 'Contract price': formatMoney(lead.money.contractPrice), 'Buyer': lead.buyer ?? '—', 'Close date': lead.dates.closes ? format(lead.dates.closes, 'MMM d, yyyy') : '—' }
  const close = () => setDlg(null)

  return (
    <CollapsibleCard title="Files" icon={FolderOpen} right={<span className="flex gap-3"><button type="button" onClick={() => picker.current?.click()} className={linkBtn}>Add</button><button type="button" onClick={() => setDlg('link')} className={linkBtn}>Camera Link</button><button type="button" onClick={() => setDlg('expand')} className={linkBtn}>Expand</button></span>}>
      <input ref={picker} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { addFile(lead.id, { name: f.name, size: f.size, kind: 'file' }); toast('File recorded locally (not uploaded)') } e.target.value = '' }} />
      {lead.files.length === 0 ? <p className="text-xs text-muted">No files on this deal yet.</p> : <ul className="space-y-1 text-xs">{lead.files.map((f) => <li key={f.id} className="flex items-center gap-2 rounded-md bg-ink/5 px-2 py-1.5">{f.kind === 'link' ? <Link2 className="size-3.5" /> : <FileText className="size-3.5" />}<span className="flex-1 truncate">{f.name}</span><span className="text-muted-2">{f.kind === 'file' ? `${Math.max(1, Math.round(f.size / 1024))} KB` : 'link'} · {format(f.at, 'MMM d')}</span></li>)}</ul>}

      <div className="mt-4 border-t border-line pt-3">
        <div className="flex items-center justify-between"><h4 className="text-eyebrow">Contracts</h4><span className="flex gap-3"><button type="button" onClick={() => setDlg('generate')} className={linkBtn}>Generate document</button><button type="button" onClick={() => setDlg('external')} className={linkBtn}>Log external contract</button></span></div>
        {lead.contractDocs.length === 0 ? <p className="mt-1 text-xs text-muted">No contracts yet.</p> : <ul className="mt-2 space-y-1 text-xs">{lead.contractDocs.map((d) => <li key={d.id} className="flex items-center justify-between rounded-md bg-ink/5 px-2 py-1.5"><span>{d.name} <span className="rounded bg-ink/10 px-1.5 text-[9px] uppercase">{d.kind}</span></span><span className="text-muted-2">{d.amount ? formatMoney(d.amount) + ' · ' : ''}{format(d.at, 'MMM d')}</span></li>)}</ul>}
      </div>

      <Dialog open={dlg === 'link'} onOpenChange={(o) => !o && close()}><DialogContent className="sm:max-w-sm"><DialogTitle>Camera link</DialogTitle><DialogDescription>Paste a link to photos. Stored locally.</DialogDescription>
        <input aria-label="Link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://example.invalid/photos" className={inp} /><Btns onCancel={close} ok="Save link" disabled={!link.trim()} onOk={() => { addFile(lead.id, { name: link, size: 0, kind: 'link' }); setLink(''); close() }} /></DialogContent></Dialog>
      <Dialog open={dlg === 'expand'} onOpenChange={(o) => !o && close()}><DialogContent className="sm:max-w-lg"><DialogTitle>All files</DialogTitle><DialogDescription>{lead.files.length} item(s)</DialogDescription>
        <ul className="max-h-72 space-y-1 overflow-y-auto text-xs">{lead.files.map((f) => <li key={f.id} className="rounded-md bg-ink/5 px-2 py-1.5">{f.name}</li>)}{lead.files.length === 0 && <li className="text-muted">Nothing yet.</li>}</ul></DialogContent></Dialog>
      <Dialog open={dlg === 'generate'} onOpenChange={(o) => !o && close()}><DialogContent className="sm:max-w-md"><DialogTitle>Generate document</DialogTitle><DialogDescription>Creates a draft only. Nothing is sent.</DialogDescription>
        <select aria-label="Template" value={tpl} onChange={(e) => setTpl(e.target.value)} className={inp}>{docTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <dl className="rounded-lg border border-line p-3 text-xs">{Object.entries(merge).map(([k, v]) => <div key={k} className="flex justify-between py-0.5"><dt className="text-muted">{`{${k}}`}</dt><dd>{v}</dd></div>)}</dl>
        <Btns onCancel={close} ok="Create draft" onOk={() => { addContractDoc(lead.id, { name: docTemplates.find((t) => t.id === tpl)!.name, kind: 'draft' }); toast('Draft created. Nothing was sent.'); close() }} /></DialogContent></Dialog>
      <Dialog open={dlg === 'external'} onOpenChange={(o) => !o && close()}><DialogContent className="sm:max-w-sm"><DialogTitle>Log external contract</DialogTitle><DialogDescription>Record a contract signed elsewhere.</DialogDescription>
        <input aria-label="Document name" placeholder="Document name" value={ext.name} onChange={(e) => setExt({ ...ext, name: e.target.value })} className={inp} />
        <input aria-label="Signed date" type="date" value={ext.date} onChange={(e) => setExt({ ...ext, date: e.target.value })} className={inp} />
        <input aria-label="Amount" placeholder="Amount" inputMode="numeric" value={ext.amount} onChange={(e) => setExt({ ...ext, amount: e.target.value.replace(/\D/g, '') })} className={inp} />
        <input aria-label="File name" placeholder="File name" value={ext.file} onChange={(e) => setExt({ ...ext, file: e.target.value })} className={inp} />
        <Btns onCancel={close} ok="Log contract" disabled={!ext.name.trim()} onOk={() => { addContractDoc(lead.id, { name: ext.name, kind: 'external', amount: ext.amount ? Number(ext.amount) : null, fileName: ext.file }); setExt({ name: '', date: '', amount: '', file: '' }); close() }} /></DialogContent></Dialog>
    </CollapsibleCard>
  )
}
