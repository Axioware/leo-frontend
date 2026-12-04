import { useState } from 'react'
import { ArrowLeft, ChevronDown, MapPin, MoreHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PhoneNumber } from '@/components/comms/PhoneNumber'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { commsUsers, lineBadge, userById } from '@/mocks/comms/lines'
import { useCommsStore } from '@/stores/comms.store'
import { useUiStore } from '@/stores/ui.store'
import { cn } from '@/lib/utils'
import type { Thread } from '@/types/comms'

export function ThreadHeader({ thread: t, onBack }: { thread: Thread; onBack?: () => void }) {
  const { setProperty, assign, editContact, blockThread } = useCommsStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [dlg, setDlg] = useState<null | 'edit' | 'block'>(null)
  const [f, setF] = useState({ contactName: t.contactName, phone: t.phone, email: t.email ?? '' })
  const assignee = userById(t.assigneeId)
  const dot = t.temperature === 'hot' ? 'bg-orange-400' : t.temperature === 'dead' ? 'bg-muted-2' : 'bg-success'
  return (
    <div className="space-y-1.5 border-b border-line px-4 py-3">
      <div className="flex items-start gap-3">
        {onBack && <button type="button" aria-label="Back to conversations" onClick={onBack} className="mt-0.5 flex size-8 items-center justify-center rounded-lg border border-line md:hidden"><ArrowLeft className="size-4" /></button>}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-bold">{t.contactName}{t.blocked && <span className="ml-2 text-[10px] text-danger">Blocked</span>}</h2>
          {t.isSaved && <p className="flex items-center gap-1.5 text-[11px] text-muted"><span className={cn('size-2 rounded-full', dot)} aria-hidden />{t.pipeline}<ChevronDown className="size-3" aria-hidden />{t.stage}<span>· {t.leadAgeDays}d</span></p>}
          <p className="text-[11px] text-muted"><PhoneNumber value={t.phone} copy />{t.email && <> · {t.email}</>}</p>
        </div>
        {t.leadId && <Link to={`/leads/${t.leadId}`} className="inline-flex h-8 items-center rounded-lg border border-brand/60 px-3 text-xs font-medium text-brand hover:bg-brand/10">Open lead →</Link>}
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="More actions" className="flex size-8 items-center justify-center rounded-lg border border-line hover:bg-ink/10"><MoreHorizontal className="size-4" aria-hidden /></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 border border-line bg-surface">
            <DropdownMenuItem onClick={() => { setF({ contactName: t.contactName, phone: t.phone, email: t.email ?? '' }); setDlg('edit') }}>Edit contact</DropdownMenuItem>
            <DropdownMenuItem className="text-danger" onClick={() => setDlg('block')}>Block</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {t.addresses.length > 0 && (
          <Popover>
            <PopoverTrigger className="inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-[11px] hover:bg-ink/10" aria-label="Choose property"><MapPin className="size-3 shrink-0" aria-hidden /><span className="truncate">{t.addresses[t.propertyIdx]}</span><ChevronDown className="size-3" aria-hidden /></PopoverTrigger>
            <PopoverContent align="start" className="w-72 gap-0 border border-line bg-surface p-1">{t.addresses.map((a, i) => <button key={a} type="button" onClick={() => setProperty(t.id, i)} className={cn('rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5', i === t.propertyIdx && 'bg-brand/10')}>{a}</button>)}</PopoverContent>
          </Popover>
        )}
        <Popover>
          <PopoverTrigger className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-[11px] hover:bg-ink/10" aria-label="Change assignee"><span className="rounded bg-violet-600 px-1 text-[8px] font-bold text-white">{lineBadge(t.lineId)}</span>{assignee?.name ?? 'Unassigned'}<ChevronDown className="size-3" aria-hidden /></PopoverTrigger>
          <PopoverContent align="start" className="w-48 gap-0 border border-line bg-surface p-1">{commsUsers.map((u) => <button key={u.id} type="button" onClick={() => assign(t.id, u.id)} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5">{u.name}</button>)}</PopoverContent>
        </Popover>
      </div>
      <Dialog open={dlg === 'edit'} onOpenChange={(o) => !o && setDlg(null)}><DialogContent className="sm:max-w-sm"><DialogTitle>Edit contact</DialogTitle><DialogDescription>Updates this conversation locally.</DialogDescription>
        {(['contactName', 'phone', 'email'] as const).map((k) => <input key={k} aria-label={k} placeholder={k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="h-9 rounded-lg border border-line bg-paper px-3 text-xs" />)}
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setDlg(null)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" disabled={!f.contactName.trim()} onClick={() => { editContact(t.id, f); setDlg(null) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Save</button></div></DialogContent></Dialog>
      <Dialog open={dlg === 'block'} onOpenChange={(o) => !o && setDlg(null)}><DialogContent className="sm:max-w-sm"><DialogTitle>Block {t.contactName}?</DialogTitle><DialogDescription>Marks this thread as blocked locally. Nothing is sent to a carrier.</DialogDescription>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setDlg(null)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={() => { blockThread(t.id); setDlg(null); toast('Thread blocked (local)') }} className="h-9 rounded-lg bg-danger px-4 text-xs font-medium text-white">Block</button></div></DialogContent></Dialog>
    </div>
  )
}
