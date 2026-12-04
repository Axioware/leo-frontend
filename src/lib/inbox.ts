import { DEMO_NOW } from '@/mocks/now'
import { CURRENT_COMMS_USER, userById } from '@/mocks/comms/lines'
import { formatDuration, formatAge } from '@/lib/format'
import type { InboxScope, InboxSort, InboxTab, SavedThreadFilter, Thread, ThreadFilterState, TimelineEvent } from '@/types/comms'

export function previewOf(events: TimelineEvent[]): string {
  const e = [...events].filter((x) => x.kind !== 'note').sort((a, b) => b.at - a.at)[0]
  if (!e) return 'No messages yet'
  switch (e.kind) {
    case 'text': return `${e.direction === 'out' ? 'You: ' : ''}${e.body}`
    case 'call': return e.outcome === 'missed' ? 'Missed call' : e.outcome === 'no_answer' ? 'No answer' : e.outcome === 'voicemail_left' ? `Voicemail left · ${formatDuration(e.durationSec)}` : `Call · ${formatDuration(e.durationSec)}`
    case 'voicemail': return `Voicemail · ${formatDuration(e.durationSec)}`
    case 'email': return `Email · ${e.subject}`
    case 'appointment': return 'Appointment set'
    default: return ''
  }
}

export const ageOf = (ts: number) => formatAge(DEMO_NOW.getTime() + 3_600_000 - ts)

interface ListArgs {
  threads: Thread[]
  events: Record<string, TimelineEvent[]>
  tab: InboxTab
  scope: InboxScope
  search: string
  sort: InboxSort
  filters: ThreadFilterState
  saved: SavedThreadFilter[]
}

const createdDays = { any: Infinity, today: 1, '7d': 7, '30d': 30 } as const

export function visibleThreads(a: ListArgs): Thread[] {
  const q = a.search.trim().toLowerCase()
  const saved = a.filters.savedId ? a.saved.find((s) => s.id === a.filters.savedId) : null
  const list = a.threads.filter((t) => {
    if (t.archived) return false
    // Inbox shows every thread (acceptance: 9 for the team); Unsaved narrows to numbers without a lead.
    if (a.tab === 'unsaved' && t.isSaved) return false
    if (t.side !== a.filters.side) return false
    if (a.scope === 'mine' && t.assigneeId !== CURRENT_COMMS_USER) return false
    if (q && !`${t.contactName} ${t.phone} ${previewOf(a.events[t.id] ?? [])}`.toLowerCase().includes(q)) return false
    if (a.filters.rep && t.assigneeId !== a.filters.rep) return false
    const u = userById(t.assigneeId)
    if (a.filters.team && u?.team !== a.filters.team) return false
    if (a.filters.role && u?.role !== a.filters.role) return false
    if (t.leadAgeDays > createdDays[a.filters.created]) return false
    if (saved) {
      if (!t.leadId) return false
      const c = saved.criteria
      if (c.rep && t.assigneeId !== c.rep) return false
      if (c.role && u?.role !== c.role) return false
      if (c.temperature && t.temperature !== c.temperature) return false
    }
    return true
  })
  const by = { newest: (x: Thread, y: Thread) => y.lastEventAt - x.lastEventAt, oldest: (x: Thread, y: Thread) => x.lastEventAt - y.lastEventAt, unread: (x: Thread, y: Thread) => y.unread - x.unread || y.lastEventAt - x.lastEventAt }
  return list.sort((x, y) => Number(y.starred) - Number(x.starred) || by[a.sort](x, y))
}

export const smartGroups = [
  { key: 'hot' as const, label: 'Hot and motivated' },
  { key: 'normal' as const, label: 'Everyone else' },
  { key: 'dead' as const, label: 'Closed and dead' },
]
