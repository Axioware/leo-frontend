import { useEffect, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, PenLine } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DocumentPreview } from '@/components/contracts/DocumentPreview'
import { FieldMappingPanel } from '@/components/contracts/FieldMappingPanel'
import { TemplateAboutCard } from '@/components/contracts/TemplateAboutCard'
import { TemplateUploadDropzone } from '@/components/contracts/TemplateUploadDropzone'
import { templateFormSchema, type TemplateFormValues } from '@/components/contracts/templateSchema'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { PageBand } from '@/components/page/PageBand'
import { PageBody } from '@/components/page/PageBody'
import { PageContainer } from '@/components/page/PageContainer'
import { Card } from '@/components/ui-shared/Card'
import { detectedFields, kindLabels } from '@/mocks/records'
import { blankTemplate, useContractsStore } from '@/stores/contracts.store'
import { useUiStore } from '@/stores/ui.store'
import type { TemplateField } from '@/types/records'

export default function ContractTemplatePage() {
  const { id = 'new' } = useParams()
  const navigate = useNavigate()
  const stored = useContractsStore((s) => s.templates.find((t) => t.id === id))
  const save = useContractsStore((s) => s.saveTemplate)
  const toast = useUiStore((s) => s.showToast)
  const [draftId] = useState(() => `tp_${Math.random().toString(36).slice(2, 8)}`)
  const base = stored ?? blankTemplate(id === 'new' ? draftId : id)
  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(templateFormSchema), mode: 'onChange',
    defaultValues: { name: base.name, kind: base.kind, fileNameTemplate: base.fileNameTemplate, sellerName: base.sellerName, maxSellers: base.maxSellers, extraRoles: base.extraRoles, showOn: base.showOn, requiresSignature: base.requiresSignature, movesToUnderContract: base.movesToUnderContract },
  })
  const [pdf, setPdf] = useState<{ name: string | null; pages: number; fields: TemplateField[] }>({ name: base.fileName, pages: base.pages, fields: base.fields })
  const [pdfDirty, setPdfDirty] = useState(false)
  const [reading, setReading] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const timer = useRef<number | null>(null)
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current) }, [])

  const pick = (f: { name: string; pages: number }) => {
    setReading(true)
    timer.current = window.setTimeout(() => { setPdf({ name: f.name, pages: f.pages, fields: detectedFields() }); setPdfDirty(true); setReading(false) }, 1500)
  }
  const dirty = form.formState.isDirty || pdfDirty
  const kind = form.watch('kind')
  const onSave = form.handleSubmit((v) => {
    save({ ...base, ...v, fileName: pdf.name, pages: pdf.pages, fields: pdf.fields })
    toast('Template saved (local)')
    setPdfDirty(false); form.reset(v)
    if (id === 'new') navigate(`/contracts/templates/${base.id}`, { replace: true })
  })

  return (
    <PageContainer>
      <PageBand icon={PenLine} eyebrow="Templates" title={form.watch('name') || 'New template'} subtitle={`${kindLabels[kind]} · ${pdf.name ? `${pdf.pages} pages` : 'upload the PDF to begin'}`} actions={
        <>
          <SimulatedBadge />
          <Link to="/contracts" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs hover:bg-ink/10"><ArrowLeft className="size-3.5" aria-hidden />All Templates</Link>
          <button type="button" disabled={!dirty || !form.formState.isValid} onClick={onSave} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Save</button>
        </>
      } />
      <PageBody className="mx-auto max-w-[1100px]">
        <TemplateAboutCard form={form} />
        <Card className="space-y-3">
          <h2 className="text-sm font-semibold">The contract</h2>
          <p className="text-xs text-muted">Upload the blank contract your attorney gave you. Atlas reads it, finds the spots that need something (names, the address, the price, signatures) and names each one. You check them, then Save.</p>
          {!pdf.name ? <TemplateUploadDropzone onPick={pick} busy={reading} /> : (
            <>
              <p className="flex items-center gap-4 text-xs"><b>{pdf.name}</b><button type="button" onClick={() => { setPdf({ name: null, pages: 0, fields: [] }); setPdfDirty(true) }} className="text-danger hover:underline">Remove PDF</button></p>
              <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                <DocumentPreview pages={pdf.pages} fields={pdf.fields} activeFieldId={active} onPin={setActive} />
                <FieldMappingPanel fields={pdf.fields} activeId={active} onActive={setActive} onChange={(fields) => { setPdf((p) => ({ ...p, fields })); setPdfDirty(true) }} />
              </div>
            </>
          )}
        </Card>
      </PageBody>
    </PageContainer>
  )
}
