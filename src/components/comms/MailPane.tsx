import { useState } from 'react'
import { format } from 'date-fns'
import { Info, X } from 'lucide-react'
import { ageOf } from '@/lib/inbox'
import { useCommsStore } from '@/stores/comms.store'
import { cn } from '@/lib/utils'

/** [INFERRED] Mail tab: the mailbox-connection gate is skipped; seeded mock emails are shown. */
export function MailList({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  const emails = useCommsStore((s) => s.emails)
  const [banner, setBanner] = useState(true)
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {banner && <div className="m-2 flex items-center gap-2 rounded-lg bg-brand/10 p-2 text-[11px] text-brand"><Info className="size-3.5" aria-hidden />Mailbox connected (demo)<button type="button" aria-label="Dismiss" onClick={() => setBanner(false)} className="ml-auto"><X className="size-3" /></button></div>}
      <ul>{emails.map((e) => (
        <li key={e.id}><button type="button" onClick={() => onSelect(e.id)} aria-current={selected === e.id} className={cn('flex w-full items-start gap-2 border-b border-line px-3 py-2.5 text-left hover:bg-ink/[0.04]', selected === e.id && 'bg-surface')}>
          <span className="min-w-0 flex-1"><span className={cn('block truncate text-[13px]', e.unread ? 'font-bold' : 'font-semibold')}>{e.subject}</span><span className="block truncate text-[11px] text-muted">{e.from} · {e.snippet}</span></span>
          <span className="flex shrink-0 flex-col items-end gap-1 text-[10px] text-muted">{ageOf(e.at)}{e.count > 1 && <span className="rounded-full bg-ink/10 px-1.5">{e.count}</span>}</span></button></li>
      ))}</ul>
    </div>
  )
}

export function MailThreadPane({ id }: { id: string | null }) {
  const email = useCommsStore((s) => s.emails.find((e) => e.id === id))
  if (!email) return <p className="m-auto text-xs text-muted">Select an email to read it.</p>
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <h2 className="text-base font-semibold">{email.subject}</h2>
      <ul className="mt-3 space-y-3">{email.messages.map((m) => <li key={m.id} className="rounded-xl border border-line bg-surface p-3 text-xs"><p className="mb-1 text-[10px] text-muted">{m.from} · {format(m.at, 'MMM d, h:mm a')}</p><p className="whitespace-pre-wrap">{m.body}</p></li>)}</ul>
    </div>
  )
}
