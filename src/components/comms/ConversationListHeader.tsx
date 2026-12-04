import { useEffect, useState } from 'react'
import { ArrowUpDown, Search, Sparkles, X } from 'lucide-react'
import { InboxFilterPopover, activeFilterChips } from '@/components/comms/InboxFilterPopover'
import { useCommsStore } from '@/stores/comms.store'
import type { InboxSort } from '@/types/comms'

const sortLabels: Record<InboxSort, string> = { newest: 'Newest first', oldest: 'Oldest first', unread: 'Unread first' }

export function ConversationListHeader() {
  const search = useCommsStore((s) => s.search)
  const sort = useCommsStore((s) => s.sort)
  const smart = useCommsStore((s) => s.smart)
  const filters = useCommsStore((s) => s.filters)
  const saved = useCommsStore((s) => s.savedFilters)
  const { setSearch, setSort, setFilters } = useCommsStore.getState()
  const [text, setText] = useState(search)
  useEffect(() => { const t = window.setTimeout(() => setSearch(text), 200); return () => window.clearTimeout(t) }, [text, setSearch])
  const chips = activeFilterChips(filters, saved)
  const cleared = { side: 'acquisitions', rep: null, team: null, role: null, created: 'any', savedId: null } as const
  return (
    <div className="space-y-2 border-b border-line p-3">
      <label className="relative block"><Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
        <input aria-label="Search contacts" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search contacts…" className="h-9 w-full rounded-lg border border-line bg-surface pr-3 pl-9 text-xs outline-none placeholder:text-muted-2 focus-visible:border-brand" /></label>
      <div className="flex items-center gap-2">
        <InboxFilterPopover />
        {smart ? (
          <span className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-500/50 bg-violet-500/15 px-2.5 text-xs text-violet-200"><Sparkles className="size-3.5" aria-hidden />Smart order</span>
        ) : (
          <label className="relative ml-auto"><ArrowUpDown className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
            <select aria-label="Sort conversations" value={sort} onChange={(e) => setSort(e.target.value as InboxSort)} className="h-8 appearance-none rounded-lg border border-line bg-surface pr-2 pl-7 text-xs">{(Object.keys(sortLabels) as InboxSort[]).map((k) => <option key={k} value={k}>{sortLabels[k]}</option>)}</select></label>
        )}
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">{chips.map((c) => (
          <span key={c.key} className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2 py-0.5 text-[10px] text-brand">{c.label}<button type="button" aria-label={`Remove ${c.label}`} onClick={() => setFilters({ [c.key]: cleared[c.key] })}><X className="size-3" /></button></span>
        ))}</div>
      )}
    </div>
  )
}
