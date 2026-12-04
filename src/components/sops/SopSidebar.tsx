import { ConnectDriveCard } from '@/components/sops/ConnectDriveCard'
import { SopCategoryFilter } from '@/components/sops/SopCategoryFilter'
import { SopListItem } from '@/components/sops/SopListItem'
import { SopSearch } from '@/components/sops/SopSearch'
import type { Sop, SopCategory } from '@/types/records'

interface Props { sops: Sop[]; activeId: string | undefined; term: string; onTerm: (t: string) => void; category: SopCategory | null; onCategory: (c: SopCategory | null) => void; connected: boolean }

export function SopSidebar({ sops, activeId, term, onTerm, category, onCategory, connected }: Props) {
  return (
    <aside aria-label="SOP library" className="flex h-full w-full shrink-0 flex-col gap-3 border-r border-line p-3 md:w-[260px] xl:w-[290px]">
      <ConnectDriveCard />
      <SopSearch value={term} onChange={onTerm} />
      <SopCategoryFilter value={category} onChange={onCategory} />
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto">
        {sops.map((s) => <SopListItem key={s.id} sop={s} active={s.id === activeId} term={term} />)}
        {connected && sops.length === 0 && <li className="p-4 text-center text-xs text-muted">No SOPs match '{term}'</li>}
        {!connected && <li className="rounded-lg border border-dashed border-line p-4 text-center text-xs text-muted">No SOPs linked yet.</li>}
      </ul>
    </aside>
  )
}
