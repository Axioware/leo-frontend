import { Search } from 'lucide-react'
import { DocumentPreview } from '@/components/contracts/DocumentPreview'
import { inputCls } from '@/components/forms/FormField'
import { leadFullAddress, leadPhone } from '@/lib/crm'
import { kindLabels } from '@/mocks/records'
import type { ContractTemplate, TemplateField } from '@/types/records'
import type { Lead } from '@/types/crm'
import { cn } from '@/lib/utils'

export function DealStep({ leads, query, onQuery, leadId, onPick }: { leads: Lead[]; query: string; onQuery: (q: string) => void; leadId: string | null; onPick: (id: string) => void }) {
  const q = query.trim().toLowerCase()
  const results = q.length < 2 ? [] : leads.filter((l) => `${l.name} ${leadFullAddress(l)} ${leadPhone(l)}`.toLowerCase().includes(q)).slice(0, 8)
  return (
    <div className="space-y-2">
      <label className="relative block"><Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden /><input aria-label="Search deals" autoFocus value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search by seller, address or phone" className={cn(inputCls, 'pl-9')} /></label>
      {q.length < 2 && <p className="text-xs text-muted">Type at least two characters.</p>}
      {q.length >= 2 && results.length === 0 && <p className="text-xs text-muted">No deals match.</p>}
      <ul className="max-h-64 space-y-1 overflow-y-auto">{results.map((l) => <li key={l.id}><button type="button" aria-pressed={leadId === l.id} onClick={() => onPick(l.id)} className={cn('w-full rounded-lg border px-3 py-2 text-left text-xs hover:bg-ink/5', leadId === l.id ? 'border-brand bg-brand/10' : 'border-line')}><b>{l.name}</b><span className="block text-muted">{leadFullAddress(l)}</span></button></li>)}</ul>
    </div>
  )
}

export function TemplateStep({ templates, value, onPick }: { templates: ContractTemplate[]; value: string | null; onPick: (id: string) => void }) {
  return (
    <ul className="space-y-1.5">{templates.map((t) => <li key={t.id}><button type="button" aria-pressed={value === t.id} onClick={() => onPick(t.id)} className={cn('w-full rounded-lg border px-3 py-2 text-left text-xs hover:bg-ink/5', value === t.id ? 'border-brand bg-brand/10' : 'border-line')}><b>{t.name}</b><span className="block text-muted">{kindLabels[t.kind]} · {t.pages} pages</span></button></li>)}</ul>
  )
}

export function FieldsStep({ fields, values, onChange }: { fields: TemplateField[]; values: Record<string, string>; onChange: (id: string, v: string) => void }) {
  const fillable = fields.filter((f) => f.type !== 'signature' && f.type !== 'initials')
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">Check what Atlas filled in. Anything missing is highlighted.</p>
      {fillable.map((f) => { const v = values[f.id] ?? ''; return (
        <label key={f.id} className="block space-y-1"><span className="text-eyebrow">{f.name}{f.required && ' *'}</span>
          <input aria-label={f.name} value={v} onChange={(e) => onChange(f.id, e.target.value)} className={cn(inputCls, !v && 'border-amber-500 bg-amber-500/10')} /></label>
      ) })}
      {fillable.length === 0 && <p className="text-xs text-muted">This template has no fillable fields.</p>}
    </div>
  )
}

export function ReviewStep({ pages, fields, values, summary }: { pages: number; fields: TemplateField[]; values: Record<string, string>; summary: string }) {
  const bySource: Record<string, string> = {}
  for (const f of fields) if (values[f.id]) bySource[f.source] = values[f.id]
  return (
    <div className="space-y-3"><p className="text-xs text-muted">{summary}</p><DocumentPreview pages={pages} fields={fields} values={bySource} /></div>
  )
}
