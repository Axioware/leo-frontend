import type { KeyboardEvent } from 'react'
import type { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core'
import { format } from 'date-fns'
import type { ApiCardField, BoardCardModel } from '@/lib/board-adapter'
import { formatDecimalUsd } from '@/lib/board-view'
import { formatAge } from '@/lib/format'
import { cn } from '@/lib/utils'

const glow = {
  hot: 'shadow-[0_0_14px_-2px_rgba(249,115,22,0.55)] border-orange-500/50',
  warm: 'shadow-[0_0_12px_-3px_rgba(245,158,11,0.45)] border-amber-500/40',
  cold: 'shadow-[0_0_12px_-3px_rgba(59,130,246,0.45)] border-blue-500/40',
} as const

interface ApiLeadCardProps {
  card: BoardCardModel
  /** Already limited to what D2.0 supplies (supportedCardFields). */
  fields: readonly ApiCardField[]
  /** Hand-off cards show their current Operations stage. */
  showStage?: boolean
  /** Reference time for the card ages (when the board data was fetched), so rendering stays pure. */
  now: number
  onOpen: (card: BoardCardModel) => void
  /** Drag and drop (D2.2), only when this card may be moved: its node ref, attributes and listeners. */
  drag?: { setNodeRef: (node: HTMLElement | null) => void; attributes: DraggableAttributes; listeners: DraggableSyntheticListeners; isDragging: boolean }
  /** A stage move of this card is in progress: shown as busy, not draggable. */
  pending?: boolean
  /** The copy that follows the pointer while dragging: not a board card (no card id, not focusable). */
  dragPreview?: boolean
}

/**
 * A board card in API mode. Same markup and classes as LeadCard, drawing only the fields the
 * backend supplies: no tasks, calls, texts, Open, deal type, other money or seat avatars.
 */
export function ApiLeadCard({ card, fields, showStage, now, onOpen, drag, pending, dragPreview }: ApiLeadCardProps) {
  const on = (f: ApiCardField) => fields.includes(f)
  const price = formatDecimalUsd(card.askingPrice)
  const label = `${card.address ?? 'No address yet'}, ${card.name || 'No contact yet'}`
  // Enter opens the card, except while the card is being dragged (a keyboard drag is going on);
  // the drag listeners (Space picks the card up) keep working alongside.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); if (!drag?.isDragging) onOpen(card); return }
    drag?.listeners?.onKeyDown?.(e)
  }
  const cameFrom = on('cameFrom') ? card.source?.name : undefined
  const vendor = on('vendor') ? card.vendor?.name : undefined

  return (
    <div
      ref={drag?.setNodeRef} {...drag?.attributes} {...drag?.listeners}
      role="button" tabIndex={dragPreview ? -1 : 0} aria-label={label} onKeyDown={onKey} onClick={() => onOpen(card)}
      data-card-id={dragPreview ? undefined : card.id} data-pending={pending ? 'true' : undefined} aria-busy={pending || undefined}
      className={cn(
        'group/card cursor-pointer overflow-hidden rounded-lg border border-line bg-surface text-left transition-all hover:-translate-y-px hover:shadow-lg focus-visible:outline-1 focus-visible:outline-brand',
        on('temperature') && card.temperature && glow[card.temperature],
        drag && 'touch-none',
        drag?.isDragging && 'opacity-35',
        pending && 'cursor-progress opacity-60',
        dragPreview && 'rotate-1 shadow-2xl',
      )}
    >
      <div className="space-y-1.5 px-2.5 py-3">
        <h3 className="line-clamp-2 text-[13px] leading-tight font-semibold">{card.address ?? <span className="text-muted">No address yet</span>}</h3>
        {showStage && (
          <p className="flex items-center gap-1.5 text-[11px] text-brand" data-testid="handoff-stage"><span className="sr-only">Operations stage: </span>{card.stage.name}</p>
        )}
        {((on('sellerName') && card.name) || (on('phone') && card.phone)) && (
          <p className="truncate text-[11px] text-muted">
            {on('sellerName') && card.name}{on('sellerName') && card.name && on('phone') && card.phone && ' · '}{on('phone') && card.phone}
          </p>
        )}
        {on('moneyLine') && price && <p className="flex items-center gap-2 text-xs font-semibold text-success" title="Asking price">{price}</p>}
        {on('tags') && card.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">{card.tags.map((t) => <span key={t.id} className="rounded bg-ink/10 px-1.5 py-0.5 text-[9px] text-muted">{t.name}</span>)}</div>
        )}
        <div className="space-y-1 border-t border-line pt-2 text-[10px] text-muted-2">
          {on('created') && <p>Created {format(card.createdAt, 'MMM d')} · {formatAge(now - card.createdAt)} in pipeline</p>}
          {(cameFrom || vendor) && <p className="truncate">{cameFrom}{cameFrom && vendor && ' · '}{vendor}</p>}
          {on('timeInColumn') && <div className="flex items-center justify-end pt-0.5"><span>In stage {formatAge(now - card.stageEnteredAt)}</span></div>}
        </div>
      </div>
    </div>
  )
}
