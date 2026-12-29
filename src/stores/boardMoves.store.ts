import { create } from 'zustand'
import { createMoveReconciler } from '@/lib/board-move-reconciler'
import { emptyOverlay, type MoveOverlay } from '@/lib/board-moves'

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
 */
interface BoardMovesState {
  overlays: Record<string, MoveOverlay>
  /** Applies `change` to the company's overlay; nothing happens when it returns the same object. */
  updateOverlay: (companyId: string, change: (overlay: MoveOverlay) => MoveOverlay) => void
  deniedMemberships: Record<string, true>
  denyMoves: (membershipId: string) => void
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
}))

/** The company's moves in progress (the shared empty overlay when there are none). */
export const overlayOf = (state: BoardMovesState, companyId: string | null) => (companyId ? state.overlays[companyId] ?? emptyOverlay : emptyOverlay)

/** The tab's one follow-up of unresolved moves (board-move-reconciler.ts), on the browser's timers. */
export const moveReconciler = createMoveReconciler({
  schedule: (run, ms) => {
    const timer = setTimeout(run, ms)
    return () => clearTimeout(timer)
  },
})
