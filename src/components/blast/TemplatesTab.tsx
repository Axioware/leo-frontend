import { useState } from 'react'
import { FileText } from 'lucide-react'
import { BuyerEmptyState } from '@/components/blast/BuyerEmptyState'
import { TemplateCard } from '@/components/blast/TemplateCard'
import { TemplateForm } from '@/components/blast/TemplateForm'
import { seedDeals } from '@/mocks/comms/deal'
import { useBlastStore } from '@/stores/blast.store'
import { useUiStore } from '@/stores/ui.store'

export function TemplatesTab() {
  const templates = useBlastStore((s) => s.templates)
  const buyer = useBlastStore((s) => s.buyers[0])
  const { saveTemplate, deleteTemplate, duplicateTemplate } = useBlastStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const context = { deal: seedDeals[0], buyer, repFirstName: 'Dana' }
  const done = () => setEditing(null)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Templates</h2><p className="text-xs text-muted">Templates are written against the deal: the numbers fill in when you pick one on Send a Blast.</p></div>
        {editing !== 'new' && <button type="button" onClick={() => setEditing('new')} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">New Template</button>}
      </div>
      {editing === 'new' && <TemplateForm context={context} onCancel={done} onSave={(t) => { saveTemplate(t); toast('Template saved'); done() }} />}
      {templates.length === 0 && editing !== 'new' && <BuyerEmptyState icon={FileText} title="No templates yet." description="Save a pitch once and it shows as a button above the message on Send a Blast." />}
      <div className="grid gap-3 lg:grid-cols-2">{templates.map((t) => (editing === t.id
        ? <TemplateForm key={t.id} initial={t} context={context} onCancel={done} onSave={(v) => { saveTemplate({ ...v, id: t.id }); toast('Template saved'); done() }} />
        : <TemplateCard key={t.id} template={t} context={context} onEdit={() => setEditing(t.id)} onDuplicate={() => duplicateTemplate(t.id)} onDelete={() => deleteTemplate(t.id)} />))}</div>
    </div>
  )
}
