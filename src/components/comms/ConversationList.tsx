import { Archive, Flame } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { ConversationRow } from '@/components/comms/ConversationRow'
import { smartGroups } from '@/lib/inbox'
import { useCommsStore } from '@/stores/comms.store'
import { useUiStore } from '@/stores/ui.store'
import type { Thread } from '@/types/comms'

interface ListProps { threads: Thread[]; selectedId: string | null; onSelect: (id: string) => void; scope: 'mine' | 'team' }

export function ConversationList({ threads, selectedId, onSelect, scope }: ListProps) {
  const events = useCommsStore((s) => s.events)
  const smart = useCommsStore((s) => s.smart)
  const { toggleStar, setArchived, assign } = useCommsStore.getState()
  const toast = useUiStore((s) => s.showToast)
  const archive = (id: string) => { setArchived(id, true); toast('Conversation archived', { label: 'Undo', onClick: () => setArchived(id, false) }) }
  const onKey = (e: KeyboardEvent) => {
    const i = threads.findIndex((t) => t.id === selectedId)
    if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); const n = threads[Math.min(threads.length - 1, i + 1)]; if (n) onSelect(n.id) }
    if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); const n = threads[Math.max(0, i - 1)]; if (n) onSelect(n.id) }
  }
  const row = (t: Thread) => (
    <ConversationRow key={t.id} thread={t} events={events[t.id] ?? []} selected={t.id === selectedId} onSelect={() => onSelect(t.id)} onStar={() => toggleStar(t.id)} onArchive={() => archive(t.id)} onAssign={(u) => assign(t.id, u)} />
  )
  if (threads.length === 0) {
    return (
      <p className="p-6 text-center text-xs leading-relaxed text-muted">
        {scope === 'mine' ? 'Nothing for you yet. Conversations on your leads, your line, or calls you took land here. Switch to All team to see every thread, including the unclaimed ones nobody owns yet.' : 'No conversations match.'}
      </p>
    )
  }
  return (
    <ul role="listbox" aria-label="Conversations" tabIndex={0} onKeyDown={onKey} className="min-h-0 flex-1 overflow-y-auto outline-none focus-visible:ring-1 focus-visible:ring-brand">
      {smart ? smartGroups.map((g) => {
        const items = threads.filter((t) => t.temperature === g.key)
        if (!items.length) return null
        return (
          <li key={g.key} role="presentation">
            <p className="text-eyebrow flex items-center gap-1.5 bg-paper px-3 py-1.5">{g.key === 'hot' && <Flame className="size-3 text-orange-400" aria-hidden />}{g.key === 'dead' && <Archive className="size-3" aria-hidden />}{g.label} · {items.length}</p>
            <ul role="presentation">{items.map(row)}</ul>
          </li>
        )
      }) : threads.map(row)}
    </ul>
  )
}
