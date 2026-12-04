import { SettingsCard } from '@/components/admin/SettingsCard'
import { boardList } from '@/lib/boards'
import { useBoardPrefs } from '@/stores/boardPrefs.store'

export function BoardsPanel() {
  const boards = useBoardPrefs((s) => s.boards)
  const set = useBoardPrefs((s) => s.setColumnOverride)
  return (
    <div className="space-y-4">{boardList.map((p) => {
      const ov = boards[p.board]?.columnOverrides ?? {}
      return (
        <SettingsCard key={p.id} title={p.name} description={`${p.board === 'acq' ? 'Acquisitions' : 'Dispositions'} board. Renames show on the board.`}>
          {p.stages.map((s) => <div key={s.id} className="flex items-center gap-2 text-xs"><input type="color" aria-label={`${s.name} color`} value={ov[s.id]?.color ?? '#3b82f6'} onChange={(e) => set(p.board, s.id, { color: e.target.value })} className="size-8 rounded border border-line bg-paper" /><input aria-label={`Name for ${s.name}`} value={ov[s.id]?.name ?? s.name} onChange={(e) => set(p.board, s.id, { name: e.target.value })} className="h-8 flex-1 rounded-md border border-line bg-paper px-2" /></div>)}
        </SettingsCard>
      )
    })}</div>
  )
}
