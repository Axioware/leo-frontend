import { create } from 'zustand'
import { createMoveReconciler } from '@/lib/board-move-reconciler'
import { emptyOverlay, isMoveLocked, type MoveOverlay } from '@/lib/board-moves'

/**
 * D2.2b: stage-move state of the API boards, in memory only (never persisted), shared by every board
 * page so it survives a page unmounting (Sales <-> Operations, any navigation) while a move is in
 * flight. Never used by demo mode.
 *
 *   - overlays: the moves in progress, per company id, then per lead id (board-moves.ts). A company
 *     only ever reads its own entry, so another workspace in the same tab never sees them. Updates
 *     are synchronous: `getState()` is the copy a drop checks, so a lead that is moving (pending,
 *     confirmed but not yet settled, or unresolved) can never be sent a second move.
 *   - moveReconciler (below): the follow-up reads of unresolved moves, one per company and lead,
 *     for the whole tab: board pages mounting and unmounting never lose or duplicate one.
 *   - deniedMemberships: memberships whose move the server refused with 403 (no leads.edit). Their
 *     API boards stop offering drag and drop until the page is reloaded; the server remains the
 *     authority. Keyed by membership, so another account or workspace is not affected.
 *   - leadMoves (D1a-2): moves started from the Lead Detail stage picker, per company, then per lead.
 *     A lock of its own, tied to no board, card, column or snapshot: nothing is drawn on any board
 *     for it (no ghost card). It holds while the POST is in flight and while the outcome is unknown
 *     (then the move reconciler, keyed by company and lead as for board moves, keeps reading the
 *     lead); it is released as soon as the outcome is established. A lead locked either way (board
 *     overlay or lead move) accepts no second move from either place (isLeadMoving).
 */
/** A Lead Detail move in progress: its destination, and whether its outcome is still unknown. */
export interface LeadMove {
  boardId: string
  toStageId: string
  status: 'pending' | 'unresolved'
}

const NO_LEAD_MOVES: Readonly<Record<string, LeadMove>> = Object.freeze({})

interface BoardMovesState {
  overlays: Record<string, MoveOverlay>
  /** Applies `change` to the company's overlay; nothing happens when it returns the same object. */
  updateOverlay: (companyId: string, change: (overlay: MoveOverlay) => MoveOverlay) => void
  deniedMemberships: Record<string, true>
  denyMoves: (membershipId: string) => void
  leadMoves: Record<string, Record<string, LeadMove>>
  /** Locks the lead for a Lead Detail move; false (nothing changes) when it is already moving from anywhere. */
  startLeadMove: (companyId: string, leadId: string, move: Omit<LeadMove, 'status'>) => boolean
  /** The move's outcome is unknown: the lead stays locked. */
  markLeadMoveUnresolved: (companyId: string, leadId: string) => void
  /** The outcome is established (moved, changed, refused): the lead is released. */
  endLeadMove: (companyId: string, leadId: string) => void
}

export const useBoardMovesStore = create<BoardMovesState>()((set) => ({
  overlays: {},
  updateOverlay: (companyId, change) => set((s) => {
    const current = s.overlays[companyId] ?? emptyOverlay
    const next = change(current)
    return next === current ? s : { overlays: { ...s.overlays, [companyId]: next } }
  }),
  deniedMemberships: {},
  denyMoves: (membershipId) => set((s) => (s.deniedMemberships[membershipId] ? s : { deniedMemberships: { ...s.deniedMemberships, [membershipId]: true } })),
  leadMoves: {},
  startLeadMove: (companyId, leadId, move) => {
    let started = false
    set((s) => {
      if (isLeadMoving(s, companyId, leadId)) return s
      started = true
      return { leadMoves: { ...s.leadMoves, [companyId]: { ...s.leadMoves[companyId], [leadId]: { ...move, status: 'pending' } } } }
    })
    return started
  },
  markLeadMoveUnresolved: (companyId, leadId) => set((s) => {
    const move = s.leadMoves[companyId]?.[leadId]
    return !move || move.status === 'unresolved' ? s : { leadMoves: { ...s.leadMoves, [companyId]: { ...s.leadMoves[companyId], [leadId]: { ...move, status: 'unresolved' } } } }
  }),
  endLeadMove: (companyId, leadId) => set((s) => {
    if (!s.leadMoves[companyId]?.[leadId]) return s
    const rest = { ...s.leadMoves[companyId] }
    delete rest[leadId]
    return { leadMoves: { ...s.leadMoves, [companyId]: rest } }
  }),
}))

/** The company's Lead Detail moves in progress (a shared empty record when there are none). */
export const leadMovesOf = (state: Pick<BoardMovesState, 'leadMoves'>, companyId: string | null): Readonly<Record<string, LeadMove>> =>
  (companyId ? state.leadMoves[companyId] ?? NO_LEAD_MOVES : NO_LEAD_MOVES)

/** Whether the lead has a move in progress from anywhere: a board drag (overlay) or the Lead Detail picker. */
export function isLeadMoving(state: Pick<BoardMovesState, 'overlays' | 'leadMoves'>, companyId: string | null, leadId: string): boolean {
  if (!companyId) return false
  return isMoveLocked(state.overlays[companyId] ?? emptyOverlay, leadId) || Object.hasOwn(leadMovesOf(state, companyId), leadId)
}

/** The company's moves in progress (the shared empty overlay when there are none). */
export const overlayOf = (state: BoardMovesState, companyId: string | null) => (companyId ? state.overlays[companyId] ?? emptyOverlay : emptyOverlay)

/** The tab's one follow-up of unresolved moves (board-move-reconciler.ts), on the browser's timers. */
export const moveReconciler = createMoveReconciler({
  schedule: (run, ms) => {
    const timer = setTimeout(run, ms)
    return () => clearTimeout(timer)
  },
})
