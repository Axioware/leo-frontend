import { useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { samePageText } from '@/components/contracts/samePageText'
import type { TemplateField } from '@/types/records'
import { cn } from '@/lib/utils'

const signerColor: Record<string, string> = { 'Seller 1': '#3b82f6', 'Seller 2': '#a855f7', Company: '#22c55e', default: '#f59e0b' }

interface Props {
  pages: number
  fields?: TemplateField[]
  activeFieldId?: string | null
  onPin?: (id: string) => void
  /** Rendered values (for sent documents / the review step), by field source. */
  values?: Record<string, string>
}

/** Renders fake contract pages as white paper. Pins mark detected fields. Nothing real is read. */
export function DocumentPreview({ pages, fields = [], activeFieldId, onPin, values }: Props) {
  const [zoom, setZoom] = useState(1)
  const [page, setPage] = useState(0)
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const count = Math.max(1, Math.min(pages || 3, 4))
  const go = (i: number) => { setPage(i); refs.current[i]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }
  return (
    <div className="rounded-xl border border-line bg-paper/50">
      <div className="flex items-center gap-2 border-b border-line px-3 py-1.5 text-xs">
        <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))} className="rounded p-1 hover:bg-ink/10"><Minus className="size-3.5" /></button>
        <span className="w-10 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))} className="rounded p-1 hover:bg-ink/10"><Plus className="size-3.5" /></button>
        <span className="ml-auto flex items-center gap-1">Page
          <select aria-label="Go to page" value={page} onChange={(e) => go(Number(e.target.value))} className="h-6 rounded border border-line bg-surface px-1">{Array.from({ length: count }, (_, i) => <option key={i} value={i}>{i + 1}</option>)}</select> of {count}</span>
      </div>
      <div className="max-h-[560px] space-y-4 overflow-auto p-4">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} ref={(el) => { refs.current[i] = el }} className="relative mx-auto bg-white text-[10px] leading-relaxed text-slate-700 shadow-lg" style={{ width: 420 * zoom, aspectRatio: '8.5 / 11', padding: 28 * zoom, fontSize: 9.5 * zoom }}>
            {samePageText(i).map((para, j) => <p key={j} className={cn('mb-2', j === 0 && i === 0 && 'text-center font-bold')}>{para}</p>)}
            {fields.filter((f) => f.page === i).map((f) => {
              const color = signerColor[f.signer] ?? signerColor.default
              const filled = values?.[f.source]
              return (
                <button key={f.id} type="button" onClick={() => onPin?.(f.id)} aria-label={`Field ${f.name}`} className={cn('absolute flex items-center overflow-hidden rounded-sm border text-[8px] font-medium', activeFieldId === f.id && 'ring-2 ring-offset-1')}
                  style={{ left: `${f.x}%`, top: `${f.y}%`, width: `${f.w}%`, height: `${f.h}%`, background: `${color}22`, borderColor: color, color }}>
                  {filled ?? f.name}
                </button>
              )
            })}
            <span className="absolute right-3 bottom-2 text-[8px] text-slate-400">Page {i + 1} · fake sample</span>
          </div>
        ))}
      </div>
    </div>
  )
}
