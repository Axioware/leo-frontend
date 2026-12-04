import { FileText } from 'lucide-react'
import { format } from 'date-fns'
import { MarkdownRenderer } from '@/components/chat/MarkdownRenderer'
import { Link } from 'react-router-dom'
import type { Sop } from '@/types/records'
import { cn } from '@/lib/utils'

export function SopListItem({ sop, active, term }: { sop: Sop; active: boolean; term: string }) {
  return (
    <li>
      <Link to={`/sops/${sop.id}`} aria-current={active ? 'page' : undefined} className={cn('flex items-start gap-2.5 rounded-lg px-2.5 py-2 hover:bg-ink/5', active && 'bg-brand/15')}>
        <FileText className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
        <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold"><MarkdownRenderer text={sop.title.replace(/[*_`[\]]/g, '')} highlight={term} className="!text-xs [&_p]:my-0" /></span>
          <span className="mt-0.5 flex items-center gap-2 text-[10px] text-muted"><span className="rounded bg-ink/10 px-1.5">{sop.category}</span>{format(sop.updatedAt, 'MMM d')}{sop.usedByAtlas && <span className="inline-flex items-center gap-1" title="Atlas answers from this document"><span className="size-1.5 rounded-full bg-brand" aria-hidden />Used by Atlas</span>}</span></span>
      </Link>
    </li>
  )
}
