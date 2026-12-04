import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'

export const MAX_PDF_BYTES = 25 * 1024 * 1024

export function validatePdf(file: { name: string; size: number; type: string }): string | null {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return 'PDF only. Have a Word file? In Word choose File, Save As, PDF.'
  if (file.size > MAX_PDF_BYTES) return 'That file is over 25 MB.'
  return null
}

interface Props { onPick: (file: { name: string; pages: number }) => void; busy?: boolean }

/** Local file pick only: the file is never read or uploaded. Only its name is kept, with a fake page count. */
export function TemplateUploadDropzone({ onPick, busy }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState(false)
  const take = (f: File | undefined) => {
    if (!f) return
    const err = validatePdf(f)
    setError(err)
    if (!err) onPick({ name: f.name, pages: 3 + (f.size % 3) })
  }
  return (
    <div>
      <div onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]) }}
        className={`flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center ${over ? 'border-brand bg-brand/5' : 'border-line'}`}>
        <Upload className="size-8 text-muted-2" aria-hidden />
        <p className="text-sm font-semibold">{busy ? 'Reading your contract…' : 'Upload your blank contract (PDF)'}</p>
        <p className="text-xs text-muted">Drop the file here, or click to pick it. PDF only, up to 25 MB.</p>
        <input ref={input} type="file" accept="application/pdf,.pdf" hidden aria-label="Choose a PDF" onChange={(e) => { take(e.target.files?.[0]); e.target.value = '' }} />
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="mt-1 h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Choose a PDF</button>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      </div>
      <p className="mt-2 text-[11px] text-muted">Have a Word file? In Word choose File, Save As, PDF.</p>
    </div>
  )
}
