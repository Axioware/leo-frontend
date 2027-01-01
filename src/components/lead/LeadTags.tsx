import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Tag } from 'lucide-react'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { useCan } from '@/hooks/useCan'
import { boardKeys, shouldRetryBoardRead } from '@/lib/board-view'
import { leadKeys } from '@/lib/lead-detail'
import { classifyTagFailure, searchTags, tagColors, tagOptions } from '@/lib/lead-tags'
import { beginLeadWrite } from '@/lib/lead-writes'
import { listTags } from '@/services/api/boards'
import { apiClient } from '@/services/api/client'
import { toApiError } from '@/services/api/errors'
import { addLeadTag, removeLeadTag } from '@/services/api/lead-tags'
import { useAuthStore } from '@/stores/auth.store'
import type { ApiTagRef } from '@/types/api/board'
import type { LeadDetail } from '@/types/api/lead'

const pill = 'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px]'
const LABEL = 'Tags on this deal'
/** The empty control's accessible name keeps its visible text ("Tag +") and the LEO title. */
const EMPTY_LABEL = `Tag +: ${LABEL}`

/** A tag's pill: a tint of its colour with a coloured outline; no colour, the neutral pill. Not clickable [LEO]. */
function TagPill({ tag }: { tag: ApiTagRef }) {
  const colors = tagColors(tag.color)
  return (
    <span className={`${pill} ${colors ? '' : 'border-line'}`} style={colors ?? undefined} data-testid="lead-tag" data-tag-id={tag.id}>
      {tag.name}
    </span>
  )
}

/**
 * D2.4b-1: the lead's tags in the API Lead Detail header (after the source and vendor chips) and,
 * for a member with leads.edit, the "Tags on this deal" picker [LEO]:
 *
 *   - The control reads "Tag +" while the lead has no tags, otherwise a small tag icon with "+".
 *   - The popover: "TAGS, PICK ANY NUMBER", a "Find or make a tag" search (case-insensitive,
 *     anywhere in the name) and the company's tags in their colours, the ones on the lead marked ON.
 *     A click puts the tag on or takes it off at once (PUT / DELETE leads/{id}/tags/{tag}/); there is
 *     no Save. Escape or a click outside closes it.
 *   - One tag write at a time: while one is in flight further clicks are ignored. The answer (the
 *     full lead) reaches the cache through lib/lead-writes.ts, which also orders it against expense
 *     and deal writes to the same lead. Nothing is retried.
 *   - With tags on the lead, the picker lists them at once and says separately whether the company's
 *     tags are still loading or could not be loaded (with Try again).
 *   - A failed write's message belongs to the picker session it was made in: closing the picker
 *     clears it, and an answer that arrives after the picker was closed shows nothing.
 *   - Without leads.edit the tags are shown and the control is not offered [PROP: LEO's read-only
 *     picker was not observed]. Creating a tag is not offered (the backend reserves it for
 *     settings.pipelines; LEO's rule for the picker is not settled).
 */
export function LeadTags({ lead }: { lead: LeadDetail }) {
  const canEdit = useCan('leads.edit')
  return (
    <>
      {lead.tags.map((t) => <TagPill key={t.id} tag={t} />)}
      {canEdit && <TagPicker lead={lead} />}
    </>
  )
}

function TagPicker({ lead }: { lead: LeadDetail }) {
  const companyId = useAuthStore((s) => s.context?.company.id ?? null)
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [failure, setFailure] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // A click while a tag write is in flight is ignored (the button state is not relied on).
  const writing = useRef(false)
  // Each opening of the picker is a session; a failure is shown only in the session it began in.
  const session = useRef(0)

  const catalogue = useQuery({
    queryKey: boardKeys.tags(companyId ?? ''),
    queryFn: ({ signal }) => listTags(apiClient.get, companyId as string, signal),
    enabled: companyId !== null && open,
    retry: shouldRetryBoardRead,
  })

  const detailKey = leadKeys.detail(companyId ?? '', lead.id)
  const toggle = useMutation({
    onMutate: () => ({ write: beginLeadWrite(queryClient, companyId as string, lead.id) }),
    mutationFn: ({ tagId, on }: { tagId: string; on: boolean; session: number }) => (on
      ? removeLeadTag(apiClient.delete, companyId as string, lead.id, tagId)
      : addLeadTag(apiClient.put, companyId as string, lead.id, tagId)),
    onSuccess: (answer, vars, ctx) => {
      ctx.write.answered(answer)
      if (vars.session === session.current) setFailure(null)
    },
    onError: (error, vars, ctx) => {
      ctx?.write.abandoned()
      const f = classifyTagFailure(error)
      if (vars.session === session.current) setFailure(f.message)
      if (f.reloadLead) void queryClient.invalidateQueries({ queryKey: detailKey, exact: true })
      if (f.reloadTags) void queryClient.invalidateQueries({ queryKey: boardKeys.tags(companyId ?? ''), exact: true })
    },
    onSettled: () => { writing.current = false },
  })

  const onLead = new Set(lead.tags.map((t) => t.id))
  const options = searchTags(tagOptions(catalogue.data ?? [], lead.tags), search)
  const pick = (tag: ApiTagRef) => {
    if (writing.current || companyId === null) return
    writing.current = true
    setFailure(null)
    toggle.mutate({ tagId: tag.id, on: onLead.has(tag.id), session: session.current })
  }

  const buttons = () => Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-tag-id]') ?? [])
  const moveFocus = (from: number, step: number) => {
    const all = buttons()
    if (all.length === 0) return
    const next = from + step
    if (next < 0) searchRef.current?.focus()
    else all[Math.min(next, all.length - 1)].focus()
  }

  const loadError = catalogue.isError && (
    <div className="space-y-1.5 px-1 py-2 text-xs" data-testid="tags-load-error">
      <p>The company's tags couldn't be loaded. {toApiError(catalogue.error).detail}</p>
      <button type="button" className="h-7 rounded-md border border-line px-2.5 text-[11px] hover:bg-ink/10" onClick={() => void catalogue.refetch()}>Try again</button>
    </div>
  )
  // With tags on the lead the list shows them; the catalogue's state is said on its own line.
  let note: React.ReactNode = null
  let list: React.ReactNode
  if (catalogue.isPending && lead.tags.length === 0) list = <p role="status" className="px-1 py-2 text-xs text-muted">Loading tags…</p>
  else if (catalogue.isError && options.length === 0) list = loadError
  else if (options.length === 0) {
    list = <p className="px-1 py-2 text-xs text-muted" data-testid="tags-none">{search.trim() ? `No tags match “${search.trim()}”.` : 'No tags yet.'}</p>
  } else {
    list = (
      <ul ref={listRef} aria-label="Tags" className="max-h-64 space-y-0.5 overflow-y-auto" data-testid="tag-options">
        {options.map((tag, i) => {
          const on = onLead.has(tag.id)
          const colors = tagColors(tag.color)
          return (
            <li key={tag.id}>
              <button
                type="button" aria-pressed={on} aria-disabled={toggle.isPending || undefined} data-tag-id={tag.id}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5 focus-visible:outline-1 focus-visible:outline-brand aria-disabled:opacity-60"
                onClick={() => pick(tag)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); moveFocus(i, 1) }
                  else if (e.key === 'ArrowUp') { e.preventDefault(); moveFocus(i, -1) }
                }}
              >
                <span aria-hidden className={`size-2.5 shrink-0 rounded-full border ${colors ? '' : 'border-line'}`} style={colors ? { backgroundColor: colors.borderColor, borderColor: colors.borderColor } : undefined} />
                <span className="flex-1 truncate">{tag.name}</span>
                {on && <span aria-hidden className="text-[10px] font-semibold text-brand" data-testid="tag-on">ON</span>}
              </button>
            </li>
          )
        })}
      </ul>
    )
    if (catalogue.isPending) note = <p role="status" className="px-1 text-xs text-muted" data-testid="tags-loading">Loading the company's tags…</p>
    else if (catalogue.isError) note = loadError
  }

  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) { session.current += 1; setSearch(''); setFailure(null) } }}>
      <PopoverTrigger
        aria-label={lead.tags.length === 0 ? EMPTY_LABEL : LABEL} title={LABEL} data-testid="lead-tags-control"
        className={`${pill} border-dashed border-line text-muted hover:bg-ink/5 focus-visible:outline-1 focus-visible:outline-brand`}
      >
        {lead.tags.length === 0 ? 'Tag +' : <><Tag aria-hidden className="size-3" /><Plus aria-hidden className="size-3" /></>}
      </PopoverTrigger>
      <PopoverContent align="start" initialFocus={searchRef} className="w-64 gap-2 border border-line bg-surface p-2" data-testid="lead-tags-picker">
        <PopoverTitle className="px-1 text-[10px] font-semibold tracking-wide text-muted">TAGS, PICK ANY NUMBER</PopoverTitle>
        <input
          ref={searchRef} type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find or make a tag" aria-label="Find or make a tag"
          className="h-8 w-full rounded-md border border-line bg-paper px-2 text-xs outline-none focus-visible:border-brand"
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); moveFocus(-1, 1) } }}
        />
        {failure && <p role="alert" className="px-1 text-xs text-danger" data-testid="tags-error">{failure}</p>}
        {note}
        {list}
      </PopoverContent>
    </Popover>
  )
}
