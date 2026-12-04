import { AlertTriangle, Phone } from 'lucide-react'
import { FormRow } from '@/components/dialer/FormRow'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { lines } from '@/mocks/comms/lines'
import { useDialerStore } from '@/stores/dialer.store'

export function LinesCard() {
  const config = useDialerStore((s) => s.config)
  const { setConfig } = useDialerStore.getState()
  const vendorSelected = config.lines.some((id) => lines.find((l) => l.id === id)?.kind === 'vendor')
  const toggle = (id: string) => setConfig({ lines: config.lines.includes(id) ? config.lines.filter((l) => l !== id) : [...config.lines, id] })
  return (
    <>
      <FormRow label="Lines at once" info="How many numbers ring at the same time. The first to answer gets the call.">
        <SegmentedControl<'1' | '2' | '3'> label="Lines at once" value={String(config.linesAtOnce) as '1'} onChange={(v) => setConfig({ linesAtOnce: Number(v) as 1 | 2 | 3 })} options={[{ value: '1', label: '1 line' }, { value: '2', label: '2 lines' }, { value: '3', label: '3 lines' }]} />
      </FormRow>
      <FormRow label="Call from">
        <ul className="space-y-1.5">{lines.map((l) => (
          <li key={l.id}><label className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-xs hover:bg-ink/5">
            <input type="checkbox" checked={config.lines.includes(l.id)} onChange={() => toggle(l.id)} className="accent-[var(--brand-strong)]" /><Phone className="size-3 text-muted" aria-hidden />{l.label}<span className="ml-auto tabular-nums text-muted">{l.number}</span></label></li>
        ))}</ul>
        <p className="mt-2 text-[11px] leading-snug text-muted">Atlas takes turns with these lines: each seller's next call comes from the line that called them longest ago, so they don't see the same number every time. The first call comes from the line their lead came in on, when it's ticked.</p>
        {vendorSelected && !config.ignoreVendorWarning && (
          <div role="alert" className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-[11px] leading-snug text-amber-200">
            <p className="flex gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />We recommend calling from your Bot, Drip &amp; Dialer line instead of your lead vendor lines. Dialing a lot from vendor lines raises the risk they get flagged as spam, and then sellers see a spam warning when you call them from those numbers.</p>
            <div className="mt-2 flex items-center gap-3 pl-6"><button type="button" onClick={() => setConfig({ lines: ['line-bot'] })} className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-black">Use the Bot, Drip &amp; Dialer line</button><button type="button" onClick={() => setConfig({ ignoreVendorWarning: true })} className="underline">Ignore</button></div>
          </div>
        )}
      </FormRow>
    </>
  )
}
