import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { Switch } from '@/components/admin/ToggleRow'
import { accessHelp, allPages, roleOptions } from '@/mocks/admin'
import { useTeamStore } from '@/stores/team.store'
import { useUiStore } from '@/stores/ui.store'
import type { AccessLevel, Member } from '@/types/admin'

const levels: { id: AccessLevel; label: string }[] = [{ id: 'admin', label: 'Admin' }, { id: 'user', label: 'User' }, { id: 'readonly', label: 'Read Only' }]

function AccessPanel({ m, canEditAccess }: { m: Member; canEditAccess: boolean }) {
  const patch = useTeamStore((s) => s.patchMember)
  const toggle = (k: 'pages' | 'roles', v: string) => patch(m.id, { [k]: m[k].includes(v) ? m[k].filter((x) => x !== v) : [...m[k], v] })
  return (
    <div className="space-y-3 border-t border-line bg-paper/40 p-4 text-xs">
      <p className="text-muted">{accessHelp[m.access]}</p>
      <div className="flex items-center gap-2"><Switch checked={m.ownOnly} onChange={(b) => patch(m.id, { ownOnly: b })} label={`${m.name} sees own deals only`} disabled={!canEditAccess} /><span>Sees only their own deals</span></div>
      <div><p className="text-eyebrow mb-1">Pages</p><div className="flex flex-wrap gap-1.5">{allPages.map((p) => <button key={p} type="button" aria-pressed={m.pages.includes(p)} disabled={!canEditAccess} onClick={() => toggle('pages', p)} className={`rounded-full border px-2.5 py-1 disabled:opacity-50 ${m.pages.includes(p) ? 'border-brand bg-brand-soft text-ink' : 'border-line text-muted'}`}>{p}</button>)}</div></div>
      {!canEditAccess && <p className="text-[10.5px] text-muted-2">{m.self ? 'You can’t change your own access.' : 'Only an admin can change another admin’s access.'}</p>}
    </div>
  )
}

export function MembersPanel() {
  const { members, invites, planId } = useTeamStore()
  const seats = { solo: 1, pro: 10, enterprise: 50 }[planId]
  const patch = useTeamStore((s) => s.patchMember)
  const remove = useTeamStore((s) => s.removeMember)
  const addInvite = useTeamStore((s) => s.addInvite)
  const toast = useUiStore((s) => s.showToast)
  const [open, setOpen] = useState<string | null>(null)
  const [del, setDel] = useState<Member | null>(null)
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AccessLevel>('user')
  const [role, setRole] = useState('Acquisitions')
  const full = members.length + invites.length >= seats
  const valid = /^\S+@\S+\.\S+$/.test(email)
  return (
    <div className="space-y-4">
      {full && <div role="status" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">Every seat on {planId === 'pro' ? 'Pro' : planId === 'solo' ? 'Solo' : 'Enterprise'} is taken. Switch plans in Billing to invite more teammates.</div>}
      <div className="rounded-xl border border-line bg-surface p-4"><p className="text-eyebrow mb-2">Invite a teammate</p>
        <div className="flex flex-wrap items-end gap-2 text-xs">
          <label className="flex-1 space-y-1"><span className="text-muted">Email</span><input aria-label="Invite email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.invalid" className="h-9 w-full rounded-lg border border-line bg-paper px-2.5" /></label>
          <label className="space-y-1"><span className="text-muted">Access</span><select aria-label="Invite access" value={access} onChange={(e) => setAccess(e.target.value as AccessLevel)} className="h-9 rounded-lg border border-line bg-paper px-2">{levels.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select></label>
          <label className="space-y-1"><span className="text-muted">Role</span><select aria-label="Invite role" value={role} onChange={(e) => setRole(e.target.value)} className="h-9 rounded-lg border border-line bg-paper px-2">{roleOptions.map((r) => <option key={r}>{r}</option>)}</select></label>
          <button type="button" disabled={!valid || full} onClick={() => { addInvite({ email, access, roles: [role] }); toast('Simulated: invite created locally. No email was sent.'); setEmail('') }} className="h-9 rounded-lg bg-brand-strong px-4 font-medium text-white disabled:opacity-40">Send invite</button></div></div>
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {members.map((m) => {
          const canEdit = !m.self && !(m.access === 'admin')
          return (
            <li key={m.id}>
              <div className="flex flex-wrap items-center gap-3 px-4 py-3 text-xs">
                <span className="flex size-8 items-center justify-center rounded-full bg-brand-soft font-medium">{m.name.split(' ').map((p) => p[0]).join('')}</span>
                <div className="min-w-40 flex-1"><p className="font-medium">{m.name}{m.self && <span className="ml-1.5 text-muted-2">(you)</span>}</p><p className="text-muted">{m.email} · last login {m.lastLogin}</p></div>
                <div className="flex flex-wrap gap-1">{m.roles.map((r) => <span key={r} className="rounded-full bg-ink/10 px-2 py-0.5">{r}</span>)}</div>
                <div role="group" aria-label={`${m.name} access level`} className="inline-flex overflow-hidden rounded-lg border border-line">{levels.map((l) => <button key={l.id} type="button" aria-pressed={m.access === l.id} disabled={!canEdit} onClick={() => patch(m.id, { access: l.id })} className={`px-2.5 py-1 disabled:opacity-50 ${m.access === l.id ? 'bg-brand-strong text-white' : 'text-muted'}`}>{l.label}</button>)}</div>
                <button type="button" aria-expanded={open === m.id} aria-label={`Access details for ${m.name}`} onClick={() => setOpen(open === m.id ? null : m.id)} className="rounded p-1 hover:bg-ink/10"><ChevronDown className="size-4" /></button>
                {!m.self && <button type="button" onClick={() => { setDel(m); setStep(0) }} className="text-danger hover:underline">Remove</button>}
              </div>
              {open === m.id && <AccessPanel m={m} canEditAccess={canEdit} />}
            </li>
          )
        })}
      </ul>
      <ConfirmDialog open={!!del} onOpenChange={(o) => { if (!o) setDel(null) }} title={step === 0 ? `Remove ${del?.name}?` : 'Reassign their work'} description={step === 0 ? 'Step 1 of 2: they lose access immediately. Their deals stay in the workspace.' : 'Step 2 of 2: their open leads move to the next person in Lead Distribution (simulated).'} confirmLabel={step === 0 ? 'Continue' : 'Remove teammate'} onConfirm={() => { if (step === 0) { setStep(1); return } if (del) { remove(del.id); toast(`Simulated: ${del.name} removed locally.`) } setDel(null) }} />
    </div>
  )
}
