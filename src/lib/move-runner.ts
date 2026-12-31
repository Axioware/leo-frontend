import type { QueryClient } from '@tanstack/react-query'
import { moveOutcomeMessage, runMove, type MoveAttempt, type MoveEffects, type MoveFailure, type MoveOutcome } from '@/lib/board-moves'
import { boardKeys } from '@/lib/board-view'
import { invalidateLeadAfterMove } from '@/lib/lead-detail'
import { apiClient } from '@/services/api/client'
import { moveReconciler, useBoardMovesStore } from '@/stores/boardMoves.store'
import { useUiStore } from '@/stores/ui.store'

/** What the caller keeps locked while a move runs: the board's overlay entry, or the lead page's lead move. */
export interface MoveLock {
  /** The server has the lead at `stageId` with `version` (by its answer or by reconciliation). */
  confirmed: (version: number, stageId: string) => void
  /** The move was refused: not applied. */
  rolledBack: () => void
  /** The outcome is unknown: keep the lead locked. */
  unresolved: () => void
}

export interface ExecuteMoveOptions {
  attempt: MoveAttempt
  /** The destination's name, for the messages. */
  targetName: string
  queryClient: QueryClient
  /** The member whose moves a 403 stops offering for the session. */
  membershipId: string | null
  lock: MoveLock
  /** Handles a refusal itself (a gated-move dialog); true: no message. */
  onRefused?: (failure: MoveFailure) => boolean
  /** The outcome's message (default: the board's wording). */
  message?: (outcome: MoveOutcome, targetName: string) => string
}

/**
 * D2.2b, shared by the board's drag and drop and (D1a-2) the Lead Detail stage picker: one stage
 * move, from POST to message, with the app's session, cache and stores. Exactly the board's original
 * sequence (lib/board-moves.ts runMove): the POST is sent once and never again; a confirmed move
 * invalidates that lead's cached detail and every board view of the company; an unresolved outcome is
 * handed to the tab's move reconciler (GET of the lead only, never the POST). It does not depend on
 * the page that started it, so everything still happens if that page unmounts.
 */
export async function executeMove({ attempt, targetName, queryClient, membershipId, lock, onRefused, message = moveOutcomeMessage }: ExecuteMoveOptions): Promise<MoveOutcome> {
  const fx: MoveEffects = {
    post: apiClient.post,
    get: apiClient.get,
    confirmed: (version, stageId) => {
      lock.confirmed(version, stageId)
      // The server has this lead at a new stage/version: its cached Lead Detail is stale now. Only
      // this company's lead is invalidated.
      void invalidateLeadAfterMove(queryClient, attempt.companyId, attempt.leadId)
    },
    rolledBack: lock.rolledBack,
    unresolved: lock.unresolved,
    refreshViews: () => void queryClient.invalidateQueries({ queryKey: boardKeys.views(attempt.companyId) }),
    refreshBoards: () => void queryClient.invalidateQueries({ queryKey: boardKeys.list(attempt.companyId) }),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  }
  const outcome = await runMove(attempt, fx)
  if (outcome.kind === 'refused' && outcome.failure.disableDragging && membershipId) useBoardMovesStore.getState().denyMoves(membershipId)
  const handled = outcome.kind === 'refused' && onRefused?.(outcome.failure) === true
  if (!handled) useUiStore.getState().showToast(message(outcome, targetName))
  if (outcome.kind === 'unresolved') {
    // Established outcomes are always reported; a still-unknown one when asked (Check again) or
    // when the automatic reads have run out. The attempt keeps its form and request id; the
    // reconciler only ever reads the lead.
    moveReconciler.track(attempt, fx, (later, { manual, exhausted }) => {
      if (later.kind !== 'unresolved' || manual || exhausted) useUiStore.getState().showToast(message(later, targetName))
    })
  }
  return outcome
}
