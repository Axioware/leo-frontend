import { useMemo, useState } from 'react'
import { DealStep, FieldsStep, ReviewStep, TemplateStep } from '@/components/contracts/WizardSteps'
import { SignerRolePicker, type SignerDraft } from '@/components/contracts/SignerRolePicker'
import { renderFileName } from '@/components/contracts/templateSchema'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { detectedFields, fillValue } from '@/mocks/records'
import { useContractsStore } from '@/stores/contracts.store'
import { useCrmStore } from '@/stores/crm.store'
import { useUiStore } from '@/stores/ui.store'
import type { Signer } from '@/types/records'

const titles = ['Which deal is it for?', 'Pick a template', 'Check what Atlas filled in', 'Who signs', 'Review']

export function GenerateDocumentWizard({ open, onOpenChange, oneTimeFile }: { open: boolean; onOpenChange: (o: boolean) => void; oneTimeFile: string | null }) {
  const leads = useCrmStore((s) => s.leads)
  const templates = useContractsStore((s) => s.templates)
  const create = useContractsStore((s) => s.createDocument)
  const toast = useUiStore((s) => s.showToast)
  const oneTime = oneTimeFile !== null
  const ready = templates.filter((t) => t.fileName && t.requiresSignature)
  const [step, setStep] = useState(0)
  const [query, setQuery] = useState('')
  const [leadId, setLeadId] = useState<string | null>(null)
  const [tplId, setTplId] = useState<string | null>(null)
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [signerEdits, setSignerEdits] = useState<Record<string, Partial<SignerDraft>>>({})
  const lead = leads.find((l) => l.id === leadId)
  const tpl = templates.find((t) => t.id === tplId)
  const fields = oneTime ? detectedFields() : tpl?.fields ?? []
  const values = useMemo(() => Object.fromEntries(fields.map((f) => [f.id, edits[f.id] ?? fillValue(lead, f.source)])), [fields, edits, lead])
  const maxSellers = oneTime ? 2 : tpl?.maxSellers ?? 1
  const baseSigners = useMemo<SignerDraft[]>(() => {
    const out: SignerDraft[] = Array.from({ length: maxSellers }, (_, i) => ({
      id: `s${i}`, role: `Seller ${i + 1}`, name: i === 0 ? lead?.name ?? '' : '', email: i === 0 ? lead?.contacts[0]?.email ?? '' : '', phone: i === 0 ? lead?.contacts[0]?.phone ?? '' : '', on: i === 0, optional: i > 0,
    }))
    for (const r of oneTime ? ['Your company, the buyer'] : tpl?.extraRoles ?? []) out.push({ id: `r_${r}`, role: r, name: r.includes('company') ? 'Dana Ruiz' : '', email: r.includes('company') ? 'dana@example.invalid' : '', phone: '', on: true, optional: false })
    return out.map((s) => ({ ...s, ...signerEdits[s.id] }))
  }, [maxSellers, lead, tpl, oneTime, signerEdits])
  const active = baseSigners.filter((s) => s.on)
  const steps = oneTime ? [0, 2, 3, 4] : [0, 1, 2, 3, 4]
  const idx = steps.indexOf(step)
  const canNext = step === 0 ? !!leadId : step === 1 ? !!tplId : step === 3 ? active.length > 0 && active.every((s) => s.name.trim() && s.email.trim()) : true
  const templateName = oneTime ? `One-time: ${oneTimeFile}` : tpl?.name ?? ''
  const send = () => {
    if (!lead) return
    const signers: Signer[] = active.map((s) => ({ id: s.id, role: s.role, name: s.name, email: s.email, phone: s.phone, status: 'sent', viewedAt: null, signedAt: null }))
    create({ name: renderFileName(tpl?.fileNameTemplate ?? oneTimeFile ?? 'Contract').replace(/Jamie Rivera|100 Example Lane, Springfield, ST 00000/g, (m) => (m === 'Jamie Rivera' ? lead.name : fillValue(lead, 'property_full_address'))), templateId: tplId, templateName, leadId: lead.id, sellerName: lead.name, status: 'out', signers, values })
    toast('Simulated: contract queued locally. No email or text was sent.')
    onOpenChange(false)
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogTitle>Send a Contract · Step {idx + 1} of {steps.length}</DialogTitle><DialogDescription>{titles[step]}{oneTime && ` · ${oneTimeFile}`}</DialogDescription>
        {step === 0 && <DealStep leads={leads} query={query} onQuery={setQuery} leadId={leadId} onPick={setLeadId} />}
        {step === 1 && <TemplateStep templates={ready} value={tplId} onPick={setTplId} />}
        {step === 2 && <FieldsStep fields={fields} values={values} onChange={(id, v) => setEdits((e) => ({ ...e, [id]: v }))} />}
        {step === 3 && <SignerRolePicker signers={baseSigners} onChange={(next) => setSignerEdits(Object.fromEntries(next.map((s) => [s.id, s])))} />}
        {step === 4 && <ReviewStep pages={tpl?.pages ?? 3} fields={fields} values={values} summary={`${templateName} for ${lead?.name ?? ''}. ${active.length} signer${active.length === 1 ? '' : 's'}: ${active.map((s) => s.name).join(', ')}.`} />}
        <div className="flex justify-between gap-2 pt-1">
          <button type="button" disabled={idx === 0} onClick={() => setStep(steps[idx - 1])} className="h-9 rounded-lg border border-line px-4 text-xs disabled:opacity-40">Back</button>
          {step < 4 ? <button type="button" disabled={!canNext} onClick={() => setStep(steps[idx + 1])} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Next</button>
            : <button type="button" onClick={send} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Send for signature (simulated)</button>}
        </div>
      </DialogContent>
    </Dialog>
  )
}
