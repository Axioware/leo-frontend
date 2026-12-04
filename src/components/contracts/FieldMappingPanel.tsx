import { Trash2 } from 'lucide-react'
import { dealFieldOptions } from '@/mocks/records'
import type { FieldType, TemplateField } from '@/types/records'
import { cn } from '@/lib/utils'

const types: FieldType[] = ['text', 'number', 'currency', 'date', 'signature', 'initials', 'checkbox']
const signers = ['Seller 1', 'Seller 2', 'Company']
const sel = 'h-8 w-full rounded-md border border-line bg-paper px-1.5 text-[11px]'

interface Props { fields: TemplateField[]; activeId: string | null; onActive: (id: string) => void; onChange: (fields: TemplateField[]) => void }

/** [INFERRED] Detected-field list: name, type, source, required, delete. */
export function FieldMappingPanel({ fields, activeId, onActive, onChange }: Props) {
  const patch = (id: string, p: Partial<TemplateField>) => onChange(fields.map((f) => (f.id === id ? { ...f, ...p } : f)))
  return (
    <ol aria-label="Detected fields" className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
      {fields.map((f, i) => (
        <li key={f.id} onClick={() => onActive(f.id)} className={cn('space-y-2 rounded-lg border p-2.5 text-xs', activeId === f.id ? 'border-brand bg-brand/10' : 'border-line bg-surface')}>
          <div className="flex items-center gap-2">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-strong text-[10px] font-bold text-white">{i + 1}</span>
            <input aria-label={`Field ${i + 1} name`} value={f.name} onChange={(e) => patch(f.id, { name: e.target.value })} className="h-8 flex-1 rounded-md border border-line bg-paper px-2 text-xs" />
            <button type="button" aria-label={`Delete field ${f.name}`} onClick={(e) => { e.stopPropagation(); onChange(fields.filter((x) => x.id !== f.id)) }} className="text-muted-2 hover:text-danger"><Trash2 className="size-3.5" /></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Field type" className={sel} value={f.type} onChange={(e) => patch(f.id, { type: e.target.value as FieldType })}>{types.map((t) => <option key={t} value={t}>{t}</option>)}</select>
            <select aria-label="Fills from" className={sel} value={f.source} onChange={(e) => patch(f.id, { source: e.target.value })}>
              <optgroup label="Deal fields">{dealFieldOptions.map((d) => <option key={d} value={d}>{d}</option>)}</optgroup>
              <option value="Rep types it">Rep types it</option>{signers.map((s) => <option key={s} value={`Signer: ${s}`}>Signer: {s}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-[11px] text-muted"><input type="checkbox" checked={f.required} onChange={(e) => patch(f.id, { required: e.target.checked })} className="accent-[var(--brand-strong)]" />Required</label>
        </li>
      ))}
      {fields.length === 0 && <li className="p-4 text-center text-xs text-muted">No fields left. Remove the PDF and upload again to re-detect them.</li>}
    </ol>
  )
}
