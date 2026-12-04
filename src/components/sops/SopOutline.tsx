import { extractHeadings } from '@/components/chat/MarkdownRenderer'
import { cn } from '@/lib/utils'

export function SopOutline({ body }: { body: string }) {
  const heads = extractHeadings(body)
  return (
    <nav aria-label="On this page" className="sticky top-4 hidden w-48 shrink-0 self-start xl:block">
      <p className="text-eyebrow mb-2">On this page</p>
      <ul className="space-y-1 border-l border-line">{heads.map((h) => <li key={h.id}><button type="button" onClick={() => document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className={cn('block w-full py-0.5 text-left text-[11.5px] text-muted hover:text-ink', h.level === 3 ? 'pl-5' : 'pl-3')}>{h.text}</button></li>)}</ul>
    </nav>
  )
}
