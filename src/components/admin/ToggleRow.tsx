import type { ReactNode } from 'react'
import { InfoPopover } from '@/components/management/InfoPopover'

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (b: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={`relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-40 ${checked ? 'bg-brand-strong' : 'bg-ink/20'}`}>
      <span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
  )
}

interface Props { label: string; description?: ReactNode; info?: string; checked: boolean; onChange: (b: boolean) => void; disabled?: boolean }

export function ToggleRow({ label, description, info, checked, onChange, disabled }: Props) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-line px-3 py-2.5">
      <div className="min-w-0"><p className="flex items-center gap-1.5 text-xs font-medium">{label}{info && <InfoPopover text={info} label={`About ${label}`} />}</p>{description && <p className="mt-0.5 text-[11px] text-muted">{description}</p>}</div>
      <Switch checked={checked} onChange={onChange} label={label} disabled={disabled} />
    </div>
  )
}
