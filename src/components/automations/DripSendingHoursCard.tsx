import { SettingsCard } from '@/components/admin/SettingsCard'
import { Switch, ToggleRow } from '@/components/admin/ToggleRow'
import { inputCls } from '@/components/forms/FormField'
import type { Drip } from '@/types/admin'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function DripSendingHoursCard({ drip, onChange }: { drip: Drip; onChange: (p: Partial<Drip>) => void }) {
  return (
    <SettingsCard title="Sending hours and days" description="When this campaign is allowed to text.">
      <div className="flex items-center justify-between gap-3 text-xs"><span>Drip Campaign Texting hours <b>(8am – 5pm)</b></span>
        <label className="flex items-center gap-2 text-muted">Just this campaign<Switch checked={!!drip.hoursOverride} onChange={(on) => onChange({ hoursOverride: on ? { start: '09:00', end: '18:00' } : null })} label="Override hours" /></label></div>
      {drip.hoursOverride && <div className="flex gap-2"><input type="time" aria-label="Start" value={drip.hoursOverride.start} onChange={(e) => onChange({ hoursOverride: { ...drip.hoursOverride!, start: e.target.value } })} className={inputCls} /><input type="time" aria-label="End" value={drip.hoursOverride.end} onChange={(e) => onChange({ hoursOverride: { ...drip.hoursOverride!, end: e.target.value } })} className={inputCls} /></div>}
      <div className="flex items-center justify-between gap-3 text-xs"><span>Drip Campaign Texting days <b>(Mon - Fri)</b></span>
        <label className="flex items-center gap-2 text-muted">Just this campaign<Switch checked={!!drip.daysOverride} onChange={(on) => onChange({ daysOverride: on ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] : null })} label="Override days" /></label></div>
      {drip.daysOverride && <div className="flex flex-wrap gap-1.5">{days.map((d) => <label key={d} className="flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-xs"><input type="checkbox" checked={drip.daysOverride!.includes(d)} onChange={() => onChange({ daysOverride: drip.daysOverride!.includes(d) ? drip.daysOverride!.filter((x) => x !== d) : [...drip.daysOverride!, d] })} className="accent-[var(--brand-strong)]" />{d}</label>)}</div>}
      <ToggleRow label="Send immediately for new leads" description="A brand-new lead gets Step 1 right away, even outside sending hours." checked={drip.sendImmediately} onChange={(sendImmediately) => onChange({ sendImmediately })} />
      <p className="text-[11px] leading-relaxed text-muted">Texts go out on the seller's clock, so a lead in another time zone is never texted outside its own hours. Closed dates and holidays set under Settings → Business are skipped.</p>
    </SettingsCard>
  )
}
