import { tabScrollRef } from '@/lib/tabScroll'
import { ArrowRightLeft, CheckSquare, Mail, MessageSquare, Repeat } from 'lucide-react'
import type { DripActionType } from '@/types/admin'
import { cn } from '@/lib/utils'

export const actionTypes: { id: DripActionType; label: string; icon: typeof Mail; hint: string }[] = [
  { id: 'sms', label: 'SMS', icon: MessageSquare, hint: 'Texts the primary contact from your campaign number.' }, { id: 'email', label: 'Email', icon: Mail, hint: 'Emails the primary contact from the chosen mailbox.' },
  { id: 'task', label: 'Task', icon: CheckSquare, hint: 'Creates a to-do for someone on the deal.' }, { id: 'campaign', label: 'Start a campaign', icon: Repeat, hint: 'Hands the lead to another drip campaign.' },
  { id: 'move', label: 'Move stage', icon: ArrowRightLeft, hint: 'Moves the card to another column.' },
]

export function ActionTypeTabs({ value, onChange }: { value: DripActionType; onChange: (t: DripActionType) => void }) {
  return (
    <div ref={tabScrollRef} role="tablist" aria-label="Action type" className="flex flex-wrap gap-1">
      {actionTypes.map((a) => <button key={a.id} type="button" role="tab" aria-selected={value === a.id} onClick={() => onChange(a.id)} className={cn('inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px]', value === a.id ? 'bg-brand/20 text-brand' : 'text-muted hover:text-ink')}><a.icon className="size-3" aria-hidden />{a.label}</button>)}
    </div>
  )
}
