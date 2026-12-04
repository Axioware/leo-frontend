import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { SimulatedActionButton } from '@/components/admin/SimulatedActionButton'
import { inputCls } from '@/components/forms/FormField'
import { useProfileStore } from '@/stores/profile.store'
import { useUiStore } from '@/stores/ui.store'

const schema = z.object({ current: z.string().min(1, 'Required'), next: z.string().min(10, 'At least 10 characters'), again: z.string() }).refine((v) => v.next === v.again, { path: ['again'], message: 'Passwords do not match' })
type Vals = z.infer<typeof schema>

export function PasswordCard() {
  const toast = useUiStore((s) => s.showToast)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Vals>({ resolver: zodResolver(schema) })
  const f = (k: keyof Vals, label: string) => <label className="block space-y-1 text-xs"><span className="text-eyebrow">{label}</span><input type="password" autoComplete="off" aria-label={label} {...register(k)} className={inputCls} />{errors[k] && <span role="alert" className="text-danger">{errors[k]?.message}</span>}</label>
  return <SettingsCard title="Password" description="Never stored or sent anywhere."><form className="space-y-3" onSubmit={handleSubmit(() => { reset(); toast('Simulated: password change accepted locally. Nothing was stored.') })}>{f('current', 'Current password')}{f('next', 'New password')}{f('again', 'Repeat new password')}<button type="submit" className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Change password</button></form></SettingsCard>
}

export function TwoFactorCard() {
  const on = useProfileStore((s) => s.twoFactor)
  const patch = useProfileStore((s) => s.patch)
  const toast = useUiStore((s) => s.showToast)
  const [setup, setSetup] = useState(false)
  const [code, setCode] = useState('')
  return (
    <SettingsCard title="Two-factor authentication" description={on ? 'On (simulated).' : 'Off.'}>
      {on ? <button type="button" onClick={() => { patch({ twoFactor: false }); toast('Simulated: two-factor turned off.') }} className="text-xs text-danger hover:underline">Turn off</button>
        : setup ? <div className="space-y-3 text-xs"><div aria-label="Fake QR code" className="grid size-28 grid-cols-7 gap-0.5 rounded bg-white p-2">{Array.from({ length: 49 }, (_, i) => <span key={i} className={(i * 7 + (i >> 2)) % 3 === 0 ? 'bg-black' : 'bg-white'} />)}</div><p className="text-muted">Demo QR. Enter any 6 digits.</p><input aria-label="6-digit code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} className="h-9 w-32 rounded-lg border border-line bg-paper px-2.5 tabular-nums" /><button type="button" disabled={code.length !== 6} onClick={() => { patch({ twoFactor: true }); setSetup(false); setCode(''); toast('Simulated: two-factor turned on locally.') }} className="ml-2 h-9 rounded-lg bg-brand-strong px-4 text-white disabled:opacity-40">Verify</button></div>
          : <SimulatedActionButton message="two-factor setup started. No authenticator is linked." onDone={() => setSetup(true)}>Set up</SimulatedActionButton>}
    </SettingsCard>
  )
}
