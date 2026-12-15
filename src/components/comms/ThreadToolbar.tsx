import { roleLabel } from '@/lib/roleLabel'
import { ChevronDown, Filter, Lock, Users } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { EventVisibility } from '@/components/comms/MessageList'
import { commsUsers } from '@/mocks/comms/lines'

const btn = 'inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand'
const roleOptions = ['acquisitions', 'dispositions', 'underwriter', 'tc', 'manager']

export function ConversationTypeMenu({ value, onChange }: { value: EventVisibility; onChange: (v: EventVisibility) => void }) {
  const row = (k: keyof EventVisibility, label: string) => (
    <label key={k} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-ink/5"><input type="checkbox" checked={value[k]} onChange={() => onChange({ ...value, [k]: !value[k] })} className="accent-[var(--brand-strong)]" />{label}</label>
  )
  return (
    <Popover><PopoverTrigger className={btn} aria-label="Conversation types"><Filter className="size-3.5" aria-hidden />Conversation<ChevronDown className="size-3" aria-hidden /></PopoverTrigger>
      <PopoverContent align="start" className="w-48 gap-0 border border-line bg-surface p-2">
        <p className="text-eyebrow px-2 py-1">Messages</p>{row('texts', 'Texts')}{row('calls', 'Calls')}{row('emails', 'Emails')}
        <p className="text-eyebrow px-2 pt-2 pb-1">Activity</p>{row('appointments', 'Appointments')}
      </PopoverContent></Popover>
  )
}

export function ParticipantMenu({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const label = value === 'everyone' ? 'Everyone' : value.startsWith('user:') ? commsUsers.find((u) => u.id === value.slice(5))?.name ?? 'Everyone' : roleLabel(value.slice(5))
  const item = (v: string, l: string) => <button key={v} type="button" onClick={() => onChange(v)} className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs capitalize hover:bg-ink/5">{l}{value === v && <span className="text-brand">✓</span>}</button>
  return (
    <Popover><PopoverTrigger className={btn} aria-label="Participant filter"><Users className="size-3.5" aria-hidden /><span className="capitalize">{label}</span><ChevronDown className="size-3" aria-hidden /></PopoverTrigger>
      <PopoverContent align="start" className="w-52 gap-0 border border-line bg-surface p-2">
        {item('everyone', 'Everyone')}
        <p className="text-eyebrow px-2 pt-2 pb-1">Users</p>{commsUsers.map((u) => item(`user:${u.id}`, u.name))}
        <p className="text-eyebrow px-2 pt-2 pb-1">Roles</p>{roleOptions.map((r) => item(`role:${r}`, roleLabel(r)))}
      </PopoverContent></Popover>
  )
}

export function TeamNotesSwitch({ checked, onChange }: { checked: boolean; onChange: (b: boolean) => void }) {
  return <label className="ml-auto flex items-center gap-1.5 text-xs"><Lock className="size-3 text-muted" aria-hidden />Team notes<input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[var(--brand-strong)]" /></label>
}
