import { format } from 'date-fns'
import { leadAddress, leadPhone, nextTask, tempRank } from '@/lib/crm'
import { resolveRangeValue, type RangePreset } from '@/lib/date-ranges'
import { stagesForColumn } from '@/mocks/crm/pipelines'
import { personById } from '@/mocks/management/people'
import { pipelines, stageById } from '@/mocks/crm/pipelines'
import type { BoardFilters, Lead, Pipeline } from '@/types/crm'
import type { GroupId, SortId } from '@/stores/boardPrefs.store'

export function applyFilters(leads: Lead[], f: BoardFilters): Lead[] {
  const q = f.search.trim().toLowerCase()
  const range = f.created ? resolveRangeValue({ preset: f.created.preset as RangePreset, from: f.created.from, to: f.created.to }) : null
  return leads.filter((l) => {
    if (l.archived) return false
    if (q && !`${l.name} ${leadAddress(l) ?? ''} ${leadPhone(l)}`.toLowerCase().includes(q)) return false
    if ((f.channels.length || f.vendors.length) && !(f.channels.includes(l.channel) || f.vendors.includes(l.vendor))) return false
    if (f.owners.length && !Object.values(l.ownerIds).some((id) => id && f.owners.includes(id))) return false
    if (f.teams.length && !f.teams.includes(personById(l.ownerIds.acq)?.team ?? '')) return false
    if (f.temps.length && !f.temps.includes(l.temperature ?? 'none')) return false
    if (f.tags.length && !f.tags.some((t) => l.tags.includes(t) || l.listingTags.includes(t))) return false
    if (f.dealTypes.length && !(l.dealType && f.dealTypes.includes(l.dealType))) return false
    if (range && (l.createdAt < range.start.getTime() || l.createdAt > range.end.getTime())) return false
    return true
  })
}

export const hasActiveFilters = (f: BoardFilters) => !!(f.search || f.channels.length || f.vendors.length || f.owners.length || f.teams.length || f.temps.length || f.tags.length || f.dealTypes.length || f.created)

export const sortOptions: { id: SortId; label: string }[] = [
  { id: 'newest', label: 'Newest first' }, { id: 'temp', label: 'Temp, hot first' }, { id: 'open', label: 'Open' },
  { id: 'touch', label: 'Last touch, coldest' }, { id: 'updated', label: 'Last updated, newest' }, { id: 'task', label: 'Next task, soonest' },
]

export function sortLeads(leads: Lead[], sort: SortId): Lead[] {
  const arr = [...leads]
  const by: Record<SortId, (a: Lead, b: Lead) => number> = {
    newest: (a, b) => b.createdAt - a.createdAt,
    temp: (a, b) => tempRank(a.temperature) - tempRank(b.temperature) || b.createdAt - a.createdAt,
    open: (a, b) => Number(b.open) - Number(a.open) || b.createdAt - a.createdAt,
    touch: (a, b) => (a.lastContactAt ?? 0) - (b.lastContactAt ?? 0),
    updated: (a, b) => b.stageEnteredAt - a.stageEnteredAt,
    task: (a, b) => (nextTask(a)?.dueAt ?? Infinity) - (nextTask(b)?.dueAt ?? Infinity),
  }
  return arr.sort(by[sort])
}

export const groupOptions = (board: 'acq' | 'dispo'): { id: GroupId; label: string }[] => [
  { id: 'none', label: 'No grouping' }, { id: 'owner', label: 'Owner' }, { id: 'vendor', label: 'Vendor' }, { id: 'stage', label: 'Stage' },
  { id: 'temperature', label: 'Temperature' }, ...(board === 'dispo' ? [{ id: 'dealType' as GroupId, label: 'Deal type' }] : []),
]

export function groupKey(l: Lead, g: GroupId): string {
  switch (g) {
    case 'owner': return personById(l.ownerIds.dispo ?? l.ownerIds.acq)?.name ?? 'Unassigned'
    case 'vendor': return l.vendor
    case 'stage': return stageById(l.stageId)?.name ?? 'Unknown'
    case 'temperature': return l.temperature ? l.temperature[0].toUpperCase() + l.temperature.slice(1) : 'No temperature'
    case 'dealType': return l.dealType ?? 'No deal type'
    default: return 'All'
  }
}

/** Leads that appear on a pipeline's columns (Under Contract columns include deals from the other board). */
export const leadsInPipeline = (leads: Lead[], p: Pipeline) => leads.filter((l) => !l.archived && p.stages.some((s) => stagesForColumn(s.id).includes(l.stageId)))
export const boardLeads = (leads: Lead[], board: 'acq' | 'dispo') => {
  const set = new Set<string>()
  pipelines.filter((p) => p.board === board).forEach((p) => leadsInPipeline(leads, p).forEach((l) => set.add(l.id)))
  return set.size
}
export const monthKey = (ts: number) => format(ts, 'yyyy-MM')
