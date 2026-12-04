import type { ReactNode } from 'react'
import { fakeHeaders, IMPORT_DUPES, IMPORT_ROWS, targetFields, type ImportState } from '@/components/contacts/importTypes'
import { pipelines } from '@/mocks/crm/pipelines'
import { vendors } from '@/mocks/management/channels'
import { acqReps } from '@/mocks/management/people'
import { cn } from '@/lib/utils'

interface P { s: ImportState; set: (p: Partial<ImportState>) => void }
const sel = 'h-9 w-full rounded-lg border border-line bg-paper px-2.5 text-xs'

function Radio<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; l: string; disabled?: boolean; note?: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset className="space-y-2"><legend className="mb-1 text-xs font-semibold">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">{options.map((o) => (
        <label key={o.v} className={cn('flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-xs', value === o.v ? 'border-brand bg-brand/10' : 'border-line', o.disabled && 'cursor-not-allowed opacity-50')}>
          <input type="radio" name={label} checked={value === o.v} disabled={o.disabled} onChange={() => onChange(o.v)} className="mt-0.5 accent-[var(--brand-strong)]" /><span>{o.l}{o.note && <span className="block text-[10px] text-muted">{o.note}</span>}</span></label>
      ))}</div></fieldset>
  )
}
const Pick = ({ children }: { children: ReactNode }) => <div className="space-y-3">{children}</div>

export const ImportStepBodies: Record<number, (p: P) => ReactNode> = {
  0: ({ s, set }) => (
    <Pick>
      <Radio label="Where are these leads now?" value={s.where} onChange={(where) => set({ where })} options={[{ v: 'file', l: 'In a file' }, { v: 'crm', l: 'Still in my old CRM', disabled: true, note: 'Not available in demo' }]} />
      <Radio label="What is this file?" value={s.kind} onChange={(kind) => set({ kind })} options={[{ v: 'new', l: 'New leads' }, { v: 'update', l: 'Update leads already here' }]} />
      <Radio label="Do you have the file already?" value={s.hasFile} onChange={(hasFile) => set({ hasFile })} options={[{ v: 'yes', l: 'Yes, use my columns' }, { v: 'template', l: 'No, start from the template' }]} />
      <label className="block space-y-1 text-xs"><span className="text-eyebrow">File (only its name is used; nothing is uploaded)</span><input type="file" accept=".csv" aria-label="Choose a CSV" onChange={(e) => set({ fileName: e.target.files?.[0]?.name ?? s.fileName })} className="text-xs" /></label>
    </Pick>
  ),
  1: ({ s, set }) => {
    const pipe = pipelines.find((p) => p.id === s.pipelineId) ?? pipelines[0]
    return <Pick><label className="block space-y-1"><span className="text-eyebrow">Board</span><select aria-label="Board" className={sel} value={s.pipelineId} onChange={(e) => set({ pipelineId: e.target.value, stageId: pipelines.find((p) => p.id === e.target.value)!.stages[0].id })}>{pipelines.filter((p) => p.board === 'acq').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className="block space-y-1"><span className="text-eyebrow">Stage</span><select aria-label="Stage" className={sel} value={s.stageId} onChange={(e) => set({ stageId: e.target.value })}>{pipe.stages.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}</select></label></Pick>
  },
  2: ({ s, set }) => <Pick><label className="block space-y-1"><span className="text-eyebrow">Vendor</span><select aria-label="Vendor" className={sel} value={s.vendor} onChange={(e) => set({ vendor: e.target.value })}><option>None</option>{vendors.map((v) => <option key={v.name}>{v.name}</option>)}</select></label></Pick>,
  3: ({ s, set }) => <Pick><Radio label="Date created" value={s.dates} onChange={(dates) => set({ dates })} options={[{ v: 'now', l: 'Use today' }, { v: 'column', l: 'Use a date column in my file' }, { v: 'spread', l: 'Spread over the last 30 days' }]} /></Pick>,
  4: ({ s, set }) => <Pick><Radio label="Assign reps" value={s.reps} onChange={(reps) => set({ reps })} options={[{ v: 'round', l: 'Round robin across acquisitions reps' }, { v: 'one', l: 'Pick one rep' }]} />
    {s.reps === 'one' && <select aria-label="Rep" className={sel} value={s.repId} onChange={(e) => set({ repId: e.target.value })}>{acqReps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select>}</Pick>,
  5: ({ s, set }) => <Pick><Radio label="Tasks to start" value={s.tasks} onChange={(tasks) => set({ tasks })} options={[{ v: 'none', l: 'No tasks' }, { v: 'followup', l: 'A follow-up call tomorrow' }]} /></Pick>,
  6: ({ s, set }) => (
    <table className="w-full text-left text-xs"><thead><tr><th scope="col" className="text-thead p-2">File column</th><th scope="col" className="text-thead p-2">Goes to</th><th scope="col" className="text-thead p-2">Sample</th></tr></thead>
      <tbody>{fakeHeaders.map((h) => <tr key={h} className="border-t border-line"><td className="p-2">{h}</td><td className="p-2"><select aria-label={`Map ${h}`} className={sel} value={s.mapping[h]} onChange={(e) => set({ mapping: { ...s.mapping, [h]: e.target.value } })}>{targetFields.map((t) => <option key={t}>{t}</option>)}</select></td><td className="p-2 text-muted">Sample {h.toLowerCase()}</td></tr>)}</tbody></table>
  ),
  7: ({ s, set }) => <Pick><p className="text-xs text-muted">{IMPORT_DUPES} of {IMPORT_ROWS} rows look like leads that are already in Atlas.</p><Radio label="What should happen to them?" value={s.dupes} onChange={(dupes) => set({ dupes })} options={[{ v: 'skip', l: 'Skip them' }, { v: 'update', l: 'Update them' }, { v: 'add', l: 'Add anyway' }]} /></Pick>,
}
