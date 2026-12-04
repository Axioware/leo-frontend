import { FileUp, LayoutTemplate } from 'lucide-react'
import { useRef, useState } from 'react'
import { GenerateDocumentWizard } from '@/components/contracts/GenerateDocumentWizard'
import { validatePdf } from '@/components/contracts/TemplateUploadDropzone'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useContractsStore } from '@/stores/contracts.store'

export function SendContractDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const templates = useContractsStore((s) => s.templates)
  const ready = templates.filter((t) => t.fileName && t.requiresSignature)
  const [mode, setMode] = useState<null | { oneTime: string | null }>(null)
  const [err, setErr] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const close = (o: boolean) => { onOpenChange(o); if (!o) { setMode(null); setErr(null) } }
  const card = 'flex flex-1 flex-col items-start gap-2 rounded-xl border border-line p-4 text-left hover:bg-ink/5 disabled:opacity-60'
  if (mode) return <GenerateDocumentWizard open={open} onOpenChange={close} oneTimeFile={mode.oneTime} />
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-xl">
        <DialogTitle>Send a Contract</DialogTitle><DialogDescription>Is this a one-time contract, or one of your templates? Nothing is sent in the demo.</DialogDescription>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" disabled={ready.length === 0} onClick={() => setMode({ oneTime: null })} className={card}><LayoutTemplate className="size-5 text-brand" aria-hidden /><span className="text-sm font-semibold">Use a template</span><span className="text-xs text-muted">Pick one of your saved contracts.</span>{ready.length === 0 && <span className="text-xs text-danger">No template is ready to send yet.</span>}</button>
          <button type="button" onClick={() => picker.current?.click()} className={card}><FileUp className="size-5 text-brand" aria-hidden /><span className="text-sm font-semibold">One-time contract</span><span className="text-xs text-muted">Upload a PDF for this deal only. It isn't saved as a template.</span></button>
        </div>
        <input ref={picker} type="file" hidden accept="application/pdf,.pdf" aria-label="Choose a one-time PDF" onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; const v = validatePdf(f); setErr(v); if (!v) setMode({ oneTime: f.name }); e.target.value = '' }} />
        {err && <p role="alert" className="text-xs text-danger">{err}</p>}
      </DialogContent>
    </Dialog>
  )
}
