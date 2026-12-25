import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import { ApiLeadCard } from '@/components/crm/ApiLeadCard'
import type { ApiCardField, BoardCardModel } from '@/lib/board-adapter'
import { columnCards, pagingOf, remainingCount, type ColumnPaging } from '@/lib/board-pagination'
import type { BoardColumnModel } from '@/lib/board-view'

interface ApiKanbanBoardProps {
  boardName: string
  columns: BoardColumnModel[]
  fields: readonly ApiCardField[]
  handoffFolded: boolean
  /** Reference time for card ages: when the board data was fetched. */
  now: number
  /** Load more state per column id (an absent column has loaded nothing beyond the overview). */
  paging: Record<string, ColumnPaging>
  onLoadMore: (column: BoardColumnModel) => void
  /** After a refused cursor: reload the board overview. */
  onReloadBoard: () => void
  onToggleHandoff: () => void
  onOpen: (card: BoardCardModel) => void
}

const footerButton = 'w-full rounded-lg border border-line py-1.5 text-[11px] text-muted hover:text-ink disabled:cursor-wait disabled:opacity-70'

function LoadMore({ column, paging, shown, onLoadMore, onReloadBoard }: {
  column: BoardColumnModel; paging: ColumnPaging; shown: number; onLoadMore: (c: BoardColumnModel) => void; onReloadBoard: () => void
}) {
  if (paging.error) {
    return (
      <div role="alert" className="space-y-1.5 rounded-lg border border-danger/40 px-2 py-2 text-center" data-testid="load-more-error">
        <p className="text-[11px] text-danger">{paging.error.message}</p>
        {paging.error.reloadBoard
          ? <button type="button" onClick={onReloadBoard} className={footerButton}>Reload the board</button>
          : <button type="button" onClick={() => onLoadMore(column)} className={footerButton}>Try again</button>}
      </div>
    )
  }
  if (paging.cursor === null) return null // the server says there is nothing more
  const remaining = remainingCount(column.count, shown)
  return (
    <button type="button" onClick={() => onLoadMore(column)} disabled={paging.loading} aria-busy={paging.loading} className={footerButton} data-testid="load-more">
      {paging.loading ? 'Loading…' : remaining > 0 ? `Load more · ${remaining.toLocaleString()} more` : 'Load more'}
    </button>
  )
}

function ApiColumn({ column, fields, now, paging, folded, onFold, onOpen, onLoadMore, onReloadBoard }: {
  column: BoardColumnModel; fields: readonly ApiCardField[]; now: number; paging: ColumnPaging; folded?: boolean; onFold?: () => void
  onOpen: (card: BoardCardModel) => void; onLoadMore: (c: BoardColumnModel) => void; onReloadBoard: () => void
}) {
  const handoff = column.kind === 'handoff'
  const cards = columnCards(column, paging)
  if (folded) {
    return (
      <button type="button" onClick={onFold} aria-label={`Unfold ${column.name}`} className="flex w-10 shrink-0 flex-col items-center gap-3 rounded-xl border border-line bg-paper/60 py-3 text-xs text-muted hover:text-ink">
        <ChevronsRight className="size-4" aria-hidden />
        <span className="[writing-mode:vertical-rl] font-semibold">{column.name}</span>
        <span className="rounded-full bg-ink/10 px-1.5 py-0.5 text-[10px]">{column.count.toLocaleString()}</span>
      </button>
    )
  }
  return (
    <section aria-label={column.name} data-column-id={column.id} data-column-kind={column.kind} className="flex h-full w-[236px] shrink-0 flex-col rounded-xl border border-line bg-black/20" style={{ borderTopColor: column.color, borderTopWidth: 3 }}>
      <header className="mx-2 mt-1 flex items-center gap-2 border-b-2 px-1 py-2" style={{ borderBottomColor: column.color }}>
        <span className="size-2 shrink-0 rounded-full" style={{ background: column.color }} aria-hidden />
        <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold" title={column.name}>{column.name}</h2>
        <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] text-muted" data-testid="column-count">{column.count.toLocaleString()}</span>
        {onFold && <button type="button" aria-label={`Fold ${column.name} away`} onClick={onFold} className="rounded p-1 text-muted hover:text-ink"><ChevronsLeft className="size-3.5" aria-hidden /></button>}
      </header>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-3 pt-2">
        {cards.map((card) => <ApiLeadCard key={card.id} card={card} fields={fields} showStage={handoff} now={now} onOpen={onOpen} />)}
        {column.count === 0 && (
          <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-line text-[11px] text-muted-2">{handoff ? 'No deals under contract' : 'No leads in this stage'}</div>
        )}
        <LoadMore column={column} paging={paging} shown={cards.length} onLoadMore={onLoadMore} onReloadBoard={onReloadBoard} />
      </div>
    </section>
  )
}

/**
 * The API-mode board: the server's columns in the server's order, then the hand-off column.
 * Read-only: no drag and drop, no reordering, no column editing. Each column, and the hand-off,
 * loads more cards on its own when asked (Load more); counts stay the server's.
 */
export function ApiKanbanBoard({ boardName, columns, fields, handoffFolded, now, paging, onLoadMore, onReloadBoard, onToggleHandoff, onOpen }: ApiKanbanBoardProps) {
  return (
    <div className="flex h-full min-h-0 gap-3 overflow-x-auto px-4 pb-3 sm:px-6" role="list" aria-label={`${boardName} board`}>
      {columns.map((column) => {
        const handoff = column.kind === 'handoff'
        return (
          <div key={`${column.kind}:${column.id}`} role="listitem" className="flex h-full shrink-0">
            <ApiColumn column={column} fields={fields} now={now} paging={pagingOf(column, paging[column.id])} onLoadMore={onLoadMore} onReloadBoard={onReloadBoard} folded={handoff && handoffFolded} onFold={handoff ? onToggleHandoff : undefined} onOpen={onOpen} />
          </div>
        )
      })}
    </div>
  )
}
