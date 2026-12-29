import { useState } from 'react'
import { createPortal } from 'react-dom'
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent, type DragStartEvent, type KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import { ChevronsLeft, ChevronsRight } from 'lucide-react'
import { ApiLeadCard } from '@/components/crm/ApiLeadCard'
import type { ApiCardField, BoardCardModel } from '@/lib/board-adapter'
import { dropDecision, isDraggableFrom, isDropTarget, type OverlayColumn } from '@/lib/board-moves'
import { columnCards, pagingOf, remainingCount, type ColumnPaging } from '@/lib/board-pagination'
import type { BoardColumnModel } from '@/lib/board-view'
import { cn } from '@/lib/utils'

/** Stage moves (D2.2): offered only when the member may move leads. */
export interface ApiBoardMoves {
  /** Leads with a move in progress: shown as busy and not draggable. */
  pending: ReadonlySet<string>
  /** Those whose move outcome is unknown: offered Check again (a read of the lead, never the move). */
  unresolved: ReadonlySet<string>
  onCheckAgain: (card: BoardCardModel) => void
  /** A card was dropped on another stage column of this board. */
  onMove: (card: BoardCardModel, from: BoardColumnModel, to: BoardColumnModel) => void
}

interface ApiKanbanBoardProps {
  boardName: string
  columns: BoardColumnModel[]
  fields: readonly ApiCardField[]
  handoffFolded: boolean
  /** Reference time for card ages: when the board data was fetched. */
  now: number
  /** Load more state per column id (an absent column has loaded nothing beyond the overview). */
  paging: Record<string, ColumnPaging>
  /** What each column shows with moves in progress applied (count and cards); absent: the server's. */
  shown?: Record<string, OverlayColumn>
  /** Stage moves; absent: the board is read-only (no drag and drop at all). */
  moves?: ApiBoardMoves
  onLoadMore: (column: BoardColumnModel) => void
  /** After a refused cursor: reload the board overview. */
  onReloadBoard: () => void
  onToggleHandoff: () => void
  onOpen: (card: BoardCardModel) => void
}

const footerButton = 'w-full rounded-lg border border-line py-1.5 text-[11px] text-muted hover:text-ink disabled:cursor-wait disabled:opacity-70'

function LoadMore({ column, count, paging, shown, onLoadMore, onReloadBoard }: {
  column: BoardColumnModel; count: number; paging: ColumnPaging; shown: number; onLoadMore: (c: BoardColumnModel) => void; onReloadBoard: () => void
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
  const remaining = remainingCount(count, shown)
  return (
    <button type="button" onClick={() => onLoadMore(column)} disabled={paging.loading} aria-busy={paging.loading} className={footerButton} data-testid="load-more">
      {paging.loading ? 'Loading…' : remaining > 0 ? `Load more · ${remaining.toLocaleString()} more` : 'Load more'}
    </button>
  )
}

interface ColumnProps {
  column: BoardColumnModel
  count: number
  cards: BoardCardModel[]
  paging: ColumnPaging
  folded?: boolean
  onFold?: () => void
  onLoadMore: (c: BoardColumnModel) => void
  onReloadBoard: () => void
  renderCard: (card: BoardCardModel) => React.ReactNode
  /** Drop target node ref (stage columns, when moves are offered). */
  dropRef?: (node: HTMLElement | null) => void
  dropActive?: boolean
}

function ApiColumn({ column, count, cards, paging, folded, onFold, onLoadMore, onReloadBoard, renderCard, dropRef, dropActive }: ColumnProps) {
  const handoff = column.kind === 'handoff'
  if (folded) {
    return (
      <button type="button" onClick={onFold} aria-label={`Unfold ${column.name}`} className="flex w-10 shrink-0 flex-col items-center gap-3 rounded-xl border border-line bg-paper/60 py-3 text-xs text-muted hover:text-ink">
        <ChevronsRight className="size-4" aria-hidden />
        <span className="[writing-mode:vertical-rl] font-semibold">{column.name}</span>
        <span className="rounded-full bg-ink/10 px-1.5 py-0.5 text-[10px]">{count.toLocaleString()}</span>
      </button>
    )
  }
  return (
    <section
      ref={dropRef} aria-label={column.name} data-column-id={column.id} data-column-kind={column.kind} data-drop-target={dropRef ? 'true' : undefined}
      className={cn('flex h-full w-[236px] shrink-0 flex-col rounded-xl border border-line bg-black/20', dropActive && 'ring-1 ring-brand/60')}
      style={{ borderTopColor: column.color, borderTopWidth: 3 }}
    >
      <header className="mx-2 mt-1 flex items-center gap-2 border-b-2 px-1 py-2" style={{ borderBottomColor: column.color }}>
        <span className="size-2 shrink-0 rounded-full" style={{ background: column.color }} aria-hidden />
        <h2 className="min-w-0 flex-1 truncate text-[13px] font-semibold" title={column.name}>{column.name}</h2>
        <span className="rounded-full bg-ink/10 px-2 py-0.5 text-[10px] text-muted" data-testid="column-count">{count.toLocaleString()}</span>
        {onFold && <button type="button" aria-label={`Fold ${column.name} away`} onClick={onFold} className="rounded p-1 text-muted hover:text-ink"><ChevronsLeft className="size-3.5" aria-hidden /></button>}
      </header>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-2 pb-3 pt-2">
        {cards.map(renderCard)}
        {count === 0 && (
          <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-line text-[11px] text-muted-2">{handoff ? 'No deals under contract' : 'No leads in this stage'}</div>
        )}
        <LoadMore column={column} count={count} paging={paging} shown={cards.length} onLoadMore={onLoadMore} onReloadBoard={onReloadBoard} />
      </div>
    </section>
  )
}

/** A stage column that accepts drops (the hand-off column never does). */
function DroppableColumn(props: Omit<ColumnProps, 'dropRef' | 'dropActive'>) {
  const target = isDropTarget(props.column)
  const { setNodeRef, isOver } = useDroppable({ id: `column:${props.column.id}`, data: { column: props.column }, disabled: !target })
  return <ApiColumn {...props} dropRef={target ? setNodeRef : undefined} dropActive={target && isOver} />
}

interface CardProps {
  card: BoardCardModel
  column: BoardColumnModel
  fields: readonly ApiCardField[]
  now: number
  pending: boolean
  /** The move's outcome is unknown: Check again is offered under the card. */
  unresolved: boolean
  onCheckAgain: (card: BoardCardModel) => void
  onOpen: (card: BoardCardModel) => void
}

/** A card that can be picked up, unless it is a hand-off card or its move is in progress. */
function DraggableCard({ card, column, fields, now, pending, unresolved, onCheckAgain, onOpen }: CardProps) {
  const disabled = pending || !isDraggableFrom(column)
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id: card.id, data: { card, column }, disabled })
  const view = (
    <ApiLeadCard
      card={card} fields={fields} showStage={column.kind === 'handoff'} now={now} onOpen={onOpen} pending={pending}
      drag={disabled ? undefined : { setNodeRef, attributes, listeners, isDragging }}
    />
  )
  if (!unresolved) return view
  return (
    <div className="space-y-1">
      {view}
      <div className="flex items-center justify-between gap-2 rounded-md border border-line px-2 py-1 text-[10px] text-muted" data-testid="move-unresolved" data-lead-id={card.id}>
        <span>Move outcome unknown</span>
        <button type="button" onClick={() => onCheckAgain(card)} className="rounded px-1.5 py-0.5 font-semibold text-ink hover:bg-ink/10" aria-label={`Check again whether lead #${card.number} was moved`}>Check again</button>
      </div>
    </div>
  )
}

/**
 * Keyboard moves go column to column: Left / Right jump to the neighbouring drop target (stage
 * columns only), Space drops, Escape cancels. Up / Down do nothing: there is no reordering.
 */
const columnKeyboardCoordinates: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  if (event.code !== 'ArrowRight' && event.code !== 'ArrowLeft') return undefined
  event.preventDefault()
  const { collisionRect, droppableRects, droppableContainers } = context
  if (!collisionRect) return undefined
  const rects = droppableContainers.getEnabled().map((c) => droppableRects.get(c.id)).filter((r) => r !== undefined).sort((a, b) => a.left - b.left)
  const center = collisionRect.left + collisionRect.width / 2
  const next = event.code === 'ArrowRight' ? rects.find((r) => r.left > center) : [...rects].reverse().find((r) => r.left + r.width < center)
  if (!next) return undefined
  return { x: currentCoordinates.x + (next.left + (next.width - collisionRect.width) / 2 - collisionRect.left), y: currentCoordinates.y }
}

/** The column under the pointer; for keyboard drags (no pointer), the column the card overlaps. */
const collision: CollisionDetection = (args) => {
  const hit = pointerWithin(args)
  return hit.length ? hit : rectIntersection(args)
}

/**
 * The API-mode board: the server's columns in the server's order, then the hand-off column. Each
 * column, and the hand-off, loads more cards on its own when asked (Load more); counts stay the
 * server's. No reordering and no column editing.
 *
 * Stage moves (D2.2), when `moves` is given: a card can be dragged to another stage column of this
 * board (pointer or keyboard). The hand-off column is not a drop target and its cards cannot be
 * picked up; dropping on the card's own column does nothing. The page decides what a drop does.
 */
export function ApiKanbanBoard({ boardName, columns, fields, handoffFolded, now, paging, shown, moves, onLoadMore, onReloadBoard, onToggleHandoff, onOpen }: ApiKanbanBoardProps) {
  const [active, setActive] = useState<{ card: BoardCardModel; column: BoardColumnModel } | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: columnKeyboardCoordinates, keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] } }),
  )

  const list = (renderColumn: (column: BoardColumnModel, columnProps: Omit<ColumnProps, 'renderCard'>) => React.ReactNode) => (
    <div className="flex h-full min-h-0 gap-3 overflow-x-auto px-4 pb-3 sm:px-6" role="list" aria-label={`${boardName} board`}>
      {columns.map((column) => {
        const handoff = column.kind === 'handoff'
        const p = pagingOf(column, paging[column.id])
        const view = shown?.[column.id]
        return (
          <div key={`${column.kind}:${column.id}`} role="listitem" className="flex h-full shrink-0">
            {renderColumn(column, {
              column, paging: p, count: view?.count ?? column.count, cards: view?.cards ?? columnCards(column, p),
              onLoadMore, onReloadBoard, folded: handoff && handoffFolded, onFold: handoff ? onToggleHandoff : undefined,
            })}
          </div>
        )
      })}
    </div>
  )

  if (!moves) {
    return list((column, props) => (
      <ApiColumn {...props} renderCard={(card) => <ApiLeadCard key={card.id} card={card} fields={fields} showStage={column.kind === 'handoff'} now={now} onOpen={onOpen} />} />
    ))
  }

  const onDragStart = (e: DragStartEvent) => {
    const data = e.active.data.current as { card?: BoardCardModel; column?: BoardColumnModel } | undefined
    setActive(data?.card && data.column ? { card: data.card, column: data.column } : null)
  }
  const onDragEnd = (e: DragEndEvent) => {
    setActive(null)
    const from = e.active.data.current as { card?: BoardCardModel; column?: BoardColumnModel } | undefined
    const to = e.over?.data.current as { column?: BoardColumnModel } | undefined
    if (!from?.card || !from.column || !to?.column) return
    if (!dropDecision(from.column, to.column).ok) return
    moves.onMove(from.card, from.column, to.column)
  }

  return (
    <DndContext sensors={sensors} collisionDetection={collision} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActive(null)}>
      {list((column, props) => (
        <DroppableColumn
          {...props}
          renderCard={(card) => (
            <DraggableCard
              key={card.id} card={card} column={column} fields={fields} now={now} pending={moves.pending.has(card.id)}
              unresolved={moves.unresolved.has(card.id)} onCheckAgain={moves.onCheckAgain} onOpen={onOpen}
            />
          )}
        />
      ))}
      {/* In a portal: a transformed or positioned ancestor would offset the fixed-position preview
          (and with it the keyboard drag's collision rect) from the card it was picked up from. */}
      {createPortal(
        <DragOverlay>
          {active && <ApiLeadCard card={active.card} fields={fields} showStage={active.column.kind === 'handoff'} now={now} onOpen={() => undefined} dragPreview />}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  )
}
