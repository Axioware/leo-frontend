import { useEffect, useRef, useState } from 'react'
import { format } from 'date-fns'
import { ChevronLeft, ChevronRight, Link2, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MarkdownRenderer } from '@/components/chat/MarkdownRenderer'
import { SopOutline } from '@/components/sops/SopOutline'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useUiStore } from '@/stores/ui.store'
import type { Sop } from '@/types/records'

interface Props { sop: Sop; term: string; prev: Sop | null; next: Sop | null }

export function SopViewer({ sop, term, prev, next }: Props) {
  const navigate = useNavigate()
  const toast = useUiStore((s) => s.showToast)
  const root = useRef<HTMLDivElement>(null)
  const [find, setFind] = useState('')
  const [findOpen, setFindOpen] = useState(false)
  const [idx, setIdx] = useState(0)
  const [count, setCount] = useState(0)
  const hl = find || term

  useEffect(() => {
    const marks = root.current?.querySelectorAll<HTMLElement>('mark[data-match]') ?? []
    setCount(marks.length)
    marks.forEach((m, i) => { m.className = i === idx && find ? 'rounded bg-orange-400 px-0.5 text-black' : 'rounded bg-amber-400/40 px-0.5 text-inherit' })
    if (find && marks[idx]) marks[idx].scrollIntoView({ block: 'center' })
  }, [hl, idx, find, sop.id])
  useEffect(() => { setIdx(0); setFind('') }, [sop.id])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f' && root.current) { e.preventDefault(); setFindOpen(true) } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const step = (d: number) => count && setIdx((i) => (i + d + count) % count)
  const nav = 'inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs hover:bg-ink/10 disabled:opacity-40'
  return (
    <div className="flex min-h-0 flex-1 gap-6 overflow-y-auto p-6" ref={root}>
      <article className="min-w-0 max-w-[760px] flex-1">
        <header className="mb-4 space-y-2 border-b border-line pb-4">
          <p className="text-eyebrow">{sop.category} · Updated {format(sop.updatedAt, 'MMM d, yyyy')}</p>
          <div className="flex flex-wrap gap-2">
            <Tooltip><TooltipTrigger render={<span className="inline-flex" />}><button type="button" disabled className={nav}>Open source</button></TooltipTrigger><TooltipContent>Not available in demo</TooltipContent></Tooltip>
            <button type="button" onClick={() => toast('Simulated: link copied.')} className={nav}><Link2 className="size-3.5" aria-hidden />Copy link</button>
            <button type="button" onClick={() => setFindOpen((o) => !o)} aria-pressed={findOpen} className={nav}><Search className="size-3.5" aria-hidden />Find</button>
          </div>
          {findOpen && (
            <div role="search" className="flex items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1">
              <input autoFocus aria-label="Find in document" value={find} onChange={(e) => { setFind(e.target.value); setIdx(0) }} onKeyDown={(e) => { if (e.key === 'Enter') step(e.shiftKey ? -1 : 1); if (e.key === 'Escape') { setFindOpen(false); setFind('') } }} placeholder="Find in document" className="h-7 flex-1 bg-transparent text-xs outline-none" />
              <span className="text-[10px] text-muted tabular-nums">{find ? `${count ? idx + 1 : 0}/${count}` : ''}</span>
              <button type="button" aria-label="Previous match" onClick={() => step(-1)} className="rounded p-1 hover:bg-ink/10"><ChevronLeft className="size-3.5 rotate-90" /></button>
              <button type="button" aria-label="Next match" onClick={() => step(1)} className="rounded p-1 hover:bg-ink/10"><ChevronRight className="size-3.5 rotate-90" /></button>
              <button type="button" aria-label="Close find" onClick={() => { setFindOpen(false); setFind('') }} className="rounded p-1 hover:bg-ink/10"><X className="size-3.5" /></button>
            </div>
          )}
        </header>
        <MarkdownRenderer text={sop.body} highlight={hl} />
        <footer className="mt-8 flex justify-between border-t border-line pt-4">
          <button type="button" disabled={!prev} onClick={() => prev && navigate(`/sops/${prev.id}`)} className={nav}><ChevronLeft className="size-3.5" aria-hidden />{prev ? prev.title : 'Previous'}</button>
          <button type="button" disabled={!next} onClick={() => next && navigate(`/sops/${next.id}`)} className={nav}>{next ? next.title : 'Next'}<ChevronRight className="size-3.5" aria-hidden /></button>
        </footer>
      </article>
      <SopOutline body={sop.body} />
    </div>
  )
}
