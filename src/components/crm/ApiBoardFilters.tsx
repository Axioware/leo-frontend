import { useState } from 'react'
import { X } from 'lucide-react'
import { pillTrigger } from '@/components/crm/BoardControls'
import { DateRangeSelect } from '@/components/management/DateRangeSelect'
import { MultiSelectPopover } from '@/components/management/MultiSelectPopover'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { TEMPERATURE_OPTIONS } from '@/lib/board-filters'
import type { RangeValue } from '@/lib/date-ranges'
import { cn } from '@/lib/utils'
import type { ApiTag } from '@/types/api/board'

/** The tag list's state, as the page's tag query has it. */
export interface TagOptions {
  status: 'pending' | 'error' | 'success'
  tags: ApiTag[]
  error: string | null
  retry: () => void
}

interface ApiBoardFiltersProps {
  searchText: string
  searchError: string | null
  onSearchText: (text: string) => void
  onClearSearch: () => void
  temperatures: string[]
  onTemperatures: (values: string[]) => void
  created: RangeValue | null
  onCreated: (value: RangeValue | null) => void
  tags: string[]
  onTags: (values: string[]) => void
  tagOptions: TagOptions
  filterError: string | null
  canClearAll: boolean
  onClearAll: () => void
}

/**
 * "Date lead created" in API mode: the demo CreatedFilter's popover and preset list, with presets
 * resolved against the real time instead of the demo clock (the page resolves the bounds sent).
 */
function ApiCreatedFilter({ value, onChange }: { value: RangeValue | null; onChange: (v: RangeValue | null) => void }) {
  const [now] = useState(() => new Date())
  const rv: RangeValue = value ?? { preset: 'last-30' }
  return (
    <Popover>
      <PopoverTrigger className={cn(pillTrigger, value && 'border-brand/50 bg-brand/10 text-brand')}>Date lead created{value && <span className="size-1.5 rounded-full bg-brand" />}</PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-2 border border-line bg-surface p-3">
        <DateRangeSelect value={rv} onChange={(v) => onChange(v)} label="Date lead created" now={now} />
        <button type="button" onClick={() => onChange(null)} disabled={!value} className="text-left text-xs text-brand disabled:text-muted-2">Clear</button>
      </PopoverContent>
    </Popover>
  )
}

function tagStatus(options: TagOptions): React.ReactNode {
  if (options.status === 'pending') return <p role="status" className="px-3 py-2 text-xs text-muted">Loading tags…</p>
  if (options.status === 'error') {
    return (
      <div role="alert" className="flex flex-col items-start gap-1.5 px-3 py-2 text-xs">
        <span>Tags couldn't be loaded.{options.error ? ` ${options.error}` : ''}</span>
        <button type="button" onClick={options.retry} className="text-brand">Try again</button>
      </div>
    )
  }
  if (options.tags.length === 0) return <p role="status" className="px-3 py-2 text-xs text-muted">No tags yet.</p>
  return null
}

/**
 * The API-mode board toolbar's search and filters: the demo board's controls (same search box,
 * Temp / Date lead created / Tags pills), wired to the D2.0 filters. Nothing is filtered here:
 * every value goes to the server, which decides the matching cards and counts.
 */
export function ApiBoardFilters(props: ApiBoardFiltersProps) {
  const { tagOptions } = props
  return (
    <>
      <div className="relative">
        <input
          value={props.searchText} onChange={(e) => props.onSearchText(e.target.value)}
          aria-label="Search" placeholder="Search name, address, phone…"
          aria-invalid={props.searchError ? true : undefined} aria-describedby={props.searchError ? 'board-search-error' : undefined}
          className={cn('h-9 w-56 rounded-lg border border-line bg-surface px-3 pr-8 text-xs outline-none placeholder:text-muted-2 focus-visible:border-brand', props.searchError && 'border-danger')}
        />
        {props.searchText && (
          <button type="button" aria-label="Clear search" onClick={props.onClearSearch} className="absolute top-1/2 right-2 -translate-y-1/2 text-muted hover:text-ink"><X className="size-3.5" aria-hidden /></button>
        )}
      </div>
      <MultiSelectPopover label="Temp" anyText="Any temperature" value={props.temperatures} onChange={props.onTemperatures} groups={[{ options: TEMPERATURE_OPTIONS }]} />
      <ApiCreatedFilter value={props.created} onChange={props.onCreated} />
      <MultiSelectPopover
        label="Tags" anyText="Any tag" value={props.tags} onChange={props.onTags}
        groups={[{ options: tagOptions.tags.map((t) => ({ id: t.id, label: t.name })) }]} status={tagStatus(tagOptions)}
      />
      {props.canClearAll && <button type="button" onClick={props.onClearAll} className={pillTrigger}>Clear filters</button>}
      {(props.searchError || props.filterError) && (
        <p id="board-search-error" role="alert" className="text-xs text-danger">{props.searchError ?? props.filterError}</p>
      )}
    </>
  )
}
