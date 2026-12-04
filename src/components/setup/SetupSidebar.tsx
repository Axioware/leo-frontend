import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { groupSummary, phaseSummary } from '@/components/setup/setupSelectors'
import { phaseNames, setupGroups } from '@/mocks/admin'
import { cn } from '@/lib/utils'
import type { SetupStep } from '@/types/admin'

function Ring({ pct }: { pct: number }) {
  const r = 24
  const c = 2 * Math.PI * r
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label={`${pct}% complete`}>
      <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="5" /><circle cx="28" cy="28" r={r} fill="none" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(c * pct) / 100} ${c}`} transform="rotate(-90 28 28)" />
      <text x="28" y="32" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">{pct}%</text>
    </svg>
  )
}

export function SetupSidebar({ steps, onOpenGroup }: { steps: SetupStep[]; onOpenGroup: (groupId: string) => void }) {
  const [open, setOpen] = useState<string | null>(null)
  const done = steps.filter((s) => s.done).length
  const pct = Math.round((done / steps.length) * 100)
  return (
    <aside aria-label="Setup progress" className="w-full shrink-0 space-y-4 border-b border-line p-4 lg:w-[330px] lg:border-r lg:border-b-0">
      <div className="flex items-center gap-3"><Ring pct={pct} /><div><p className="text-sm font-semibold">Setup</p><p className="text-xs text-muted">{done} of {steps.length} steps done</p></div></div>
      <ul className="space-y-1">{phaseSummary(steps).map((p) => <li key={p.phase} className="flex items-center justify-between text-xs"><span>{p.name}</span><span className={p.done === p.total ? 'text-success' : 'text-muted'}>{p.done}/{p.total}</span></li>)}</ul>
      <div className="max-h-[50vh] space-y-4 overflow-y-auto lg:max-h-none">
        {[1, 2, 3].map((p) => (
          <div key={p}><p className="text-eyebrow mb-1">{phaseNames[p - 1]}</p>
            {setupGroups.filter((g) => g.phase === p).map((g) => {
              const s = groupSummary(steps, g.id)
              const complete = s.done === s.total
              return (
                <div key={g.id} className="border-b border-line last:border-0">
                  <button type="button" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)} className="flex w-full items-center gap-2 py-2 text-left text-xs">
                    <ChevronDown className={cn('size-3.5 shrink-0 transition-transform', open !== g.id && '-rotate-90')} aria-hidden /><span className="min-w-0 flex-1"><b className="block truncate">{g.title}</b><span className="block truncate text-[10.5px] text-muted">{g.description}</span></span>
                    <span className={cn('rounded-full px-2 py-0.5 text-[10px]', complete ? 'bg-success/20 text-success' : 'bg-ink/10 text-muted')}>{complete ? <Check className="inline size-3" aria-label="Complete" /> : `${s.done}/${s.total}`}</span></button>
                  {open === g.id && <ul className="mb-2 space-y-1 pl-6 text-[11px]">{steps.filter((x) => x.group === g.id).map((st) => <li key={st.id} className={st.done ? 'text-muted line-through' : ''}>{st.title}</li>)}<li><button type="button" onClick={() => onOpenGroup(g.id)} className="text-brand hover:underline">Open this group</button></li></ul>}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </aside>
  )
}
