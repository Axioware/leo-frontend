import { inputCls } from '@/components/forms/FormField'

export interface SignerDraft { id: string; role: string; name: string; email: string; phone: string; on: boolean; optional: boolean }

export function SignerRolePicker({ signers, onChange }: { signers: SignerDraft[]; onChange: (s: SignerDraft[]) => void }) {
  const patch = (id: string, p: Partial<SignerDraft>) => onChange(signers.map((s) => (s.id === id ? { ...s, ...p } : s)))
  return (
    <ul className="space-y-2">
      {signers.map((s) => (
        <li key={s.id} className="rounded-xl border border-line bg-paper/40 p-3">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold">{s.optional && <input type="checkbox" aria-label={`Include ${s.role}`} checked={s.on} onChange={(e) => patch(s.id, { on: e.target.checked })} className="accent-[var(--brand-strong)]" />}{s.role}</div>
          {s.on && <div className="grid gap-2 sm:grid-cols-3">
            <input aria-label={`${s.role} name`} placeholder="Name" value={s.name} onChange={(e) => patch(s.id, { name: e.target.value })} className={inputCls} />
            <input aria-label={`${s.role} email`} placeholder="Email" value={s.email} onChange={(e) => patch(s.id, { email: e.target.value })} className={inputCls} />
            <input aria-label={`${s.role} phone`} placeholder="(555) 010-0100" value={s.phone} onChange={(e) => patch(s.id, { phone: e.target.value })} className={inputCls} />
          </div>}
        </li>
      ))}
    </ul>
  )
}
