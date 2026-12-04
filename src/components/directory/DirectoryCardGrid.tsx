import { displayName, location } from '@/components/directory/directoryHelpers'
import { FavoriteStar } from '@/components/directory/FavoriteStar'
import { RankBadge } from '@/components/directory/RankBadge'
import type { DirectoryContact } from '@/types/records'

/** [INFERRED] card view. */
export function DirectoryCardGrid({ rows, onOpen, onFavorite }: { rows: DirectoryContact[]; onOpen: (c: DirectoryContact) => void; onFavorite: (id: string) => void }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((c) => (
        <li key={c.id}>
          <div role="button" tabIndex={0} onClick={() => onOpen(c)} onKeyDown={(e) => { if (e.key === 'Enter') onOpen(c) }} className="cursor-pointer rounded-xl border border-line bg-surface p-3 text-xs hover:bg-ink/[0.03] focus-visible:outline-1 focus-visible:outline-brand">
            <div className="flex items-center gap-2"><RankBadge rank={c.rank} /><span className="min-w-0 flex-1"><b className="block truncate text-[13px]">{displayName(c)}</b><span className="block truncate text-muted">{c.company}</span></span><FavoriteStar on={c.favorite} onToggle={() => onFavorite(c.id)} name={displayName(c)} /></div>
            <p className="mt-2 text-muted">{c.phone} · {location(c) || 'No location'}</p>
            <div className="mt-2 flex flex-wrap gap-1">{c.tags.slice(0, 4).map((t) => <span key={t} className="rounded bg-ink/10 px-1.5 py-0.5 text-[10px] text-muted">{t}</span>)}</div>
          </div>
        </li>
      ))}
    </ul>
  )
}
