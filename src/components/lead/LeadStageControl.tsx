import { useMemo } from 'react'
import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiStagePicker } from '@/components/lead/ApiStagePicker'
import { GatedMoveDialog } from '@/components/crm/GatedMoveDialog'
import { useCan } from '@/hooks/useCan'
import { useGatedMove } from '@/hooks/useGatedMove'
import { UNRESOLVED_MESSAGE, isMoveLocked, type MoveAttempt, type MoveFailure, type MoveOutcome } from '@/lib/board-moves'
import { boardKeys, classifyBoardFailure, shouldRetryBoardRead } from '@/lib/board-view'
import { invalidateLeadAfterMove, leadKeys } from '@/lib/lead-detail'
import { dialogTitle, fallbackMayOpen, handoffGateOf, opensDialog } from '@/lib/move-forms'
import { executeMove } from '@/lib/move-runner'
import { buildPicker, leadMoveMessage, type PickerStage } from '@/lib/stage-picker'
import { apiClient } from '@/services/api/client'
import { listBoards } from '@/services/api/boards'
import { useAuthStore } from '@/stores/auth.store'
import { leadMovesOf, moveReconciler, overlayOf, useBoardMovesStore } from '@/stores/boardMoves.store'
import { useUiStore } from '@/stores/ui.store'
import type { LeadDetail, MoveFormSubmission } from '@/types/api/lead'

/** A move waiting for its form (after the server answered move_form_required): nothing is locked or in flight. */
interface LeadGatedMove {
  stage: PickerStage
  gateKey: string
  /** The version and stage the refused plain move was sent from: the gated submission moves exactly that. */
  expectedVersion: number
  fromStageId: string
  requestId: string
}

/**
 * D1a-2: the stage chip of the API Lead Detail page and the real move behind it.
 *
 *   - Destinations: GET boards/ (shared board-list cache, boardKeys.list), shaped by lib/stage-picker.ts.
 *   - A move: POST leads/{id}/move/ once, with the lead's current version and the DESTINATION board
 *     and stage (lib/move-runner.ts, the board's own move sequence). Nothing is changed locally: the
 *     page shows what the server answers once the lead is read again (the lead's cached detail is
 *     invalidated on every established outcome), and every board view of the company is invalidated.
 *   - Lock: a Lead Detail move of its own (stores/boardMoves.store.ts leadMoves), tied to no board
 *     card or column; while it holds, neither this page nor a board sends another move for the lead.
 *   - Gates: the plain move goes first. When the server answers move_form_required for a gate with a
 *     dialog here (Cold, Dead, Cancelled), its form opens; submitting sends ONE new POST with the form
 *     and a request id. Nothing is ever resent automatically. Other refusals are reported.
 *   - D2.2c-4 hand-off: a lead on a Sales board moved into any stage of the Under Contract board
 *     (lib/move-forms.ts handoffGateOf, the server's rule) opens "Move to Under Contract" at once,
 *     with nothing sent until it is submitted. From an Operations board it is an ordinary move. The
 *     server still decides: a move it gates otherwise answers move_form_required (the fallback above)
 *     or gate_mismatch.
 *   - Unknown outcome: the lock stays and the tab's move reconciler reads the lead (never the POST);
 *     Check again reads it at once.
 */
export function LeadStageControl({ lead }: { lead: LeadDetail }) {
  const companyId = useAuthStore((s) => s.context?.company.id ?? null)
  const membershipId = useAuthStore((s) => s.context?.membership.id ?? null)
  const queryClient = useQueryClient()
  const canEdit = useCan('leads.edit')
  const movesDenied = useBoardMovesStore((s) => (membershipId ? s.deniedMemberships[membershipId] === true : false))
  const leadMove = useBoardMovesStore((s) => leadMovesOf(s, companyId)[lead.id] ?? null)
  const boardMoving = useBoardMovesStore((s) => (companyId ? isMoveLocked(overlayOf(s, companyId), lead.id) : false))
  // The lead being read again (after a move): its version may be about to change, so no move starts meanwhile.
  const refreshing = useIsFetching({ queryKey: leadKeys.detail(companyId ?? '', lead.id), exact: true }) > 0
  const allowed = canEdit && !movesDenied

  const boardsQuery = useQuery({
    queryKey: boardKeys.list(companyId ?? ''),
    queryFn: ({ signal }) => listBoards(apiClient.get, companyId as string, signal),
    enabled: companyId !== null && allowed,
    retry: shouldRetryBoardRead,
  })
  const model = useMemo(
    () => (boardsQuery.data ? buildPicker(boardsQuery.data, { boardId: lead.board.id, stageId: lead.stage.id }) : null),
    [boardsQuery.data, lead.board.id, lead.stage.id],
  )
  const listFailure = boardsQuery.isError ? classifyBoardFailure(boardsQuery.error) : null
  const gatedMove = useGatedMove<LeadGatedMove>()
  const gated = gatedMove.gated

  /** Locks the lead and sends the move once; null when it is already moving (nothing is sent). */
  const begin = (
    stage: PickerStage, expectedVersion: number, fromStageId: string,
    extra: { form?: MoveFormSubmission; requestId?: string; onRefused?: (failure: MoveFailure) => boolean } = {},
  ): Promise<MoveOutcome> | null => {
    if (!companyId) return null
    const cid = companyId
    const leadId = lead.id
    const store = () => useBoardMovesStore.getState()
    if (!store().startLeadMove(cid, leadId, { boardId: stage.boardId, toStageId: stage.id })) return null
    const attempt: MoveAttempt = {
      companyId: cid, leadId, boardId: stage.boardId, fromStageId, toStageId: stage.id, expectedVersion,
      ...(extra.form ? { form: extra.form, requestId: extra.requestId } : {}),
    }
    return executeMove({
      attempt, targetName: stage.name, queryClient, membershipId, message: leadMoveMessage,
      lock: {
        confirmed: () => store().endLeadMove(cid, leadId),
        rolledBack: () => store().endLeadMove(cid, leadId),
        unresolved: () => store().markLeadMoveUnresolved(cid, leadId),
      },
      onRefused: (failure) => {
        // A refusal that says the lead or the destinations changed: read the lead again too.
        if (failure.refresh !== 'none') void invalidateLeadAfterMove(queryClient, cid, leadId)
        return extra.onRefused?.(failure) === true
      },
    })
  }

  const choose = (stage: PickerStage) => {
    const expectedVersion = lead.version
    const fromStageId = lead.stage.id
    const fromKind = model?.boards.find((b) => b.current)?.kind ?? null
    const handoff = handoffGateOf({ boardId: lead.board.id, boardKind: fromKind }, { boardId: stage.boardId, boardKey: stage.boardKey })
    if (handoff && opensDialog({ key: handoff, supported: true })) {
      // The hand-off form first: nothing is locked or sent until it is submitted. Opened on the next
      // tick, after the picker has closed, so the press that chose the stage is not taken for a
      // press outside the new dialog (as the board does after a drop).
      window.setTimeout(() => {
        if (fallbackMayOpen(gatedMove.ref.current)) gatedMove.open({ stage, gateKey: handoff, expectedVersion, fromStageId })
      }, 0)
      return
    }
    const onRefused = (failure: MoveFailure) => {
      const gate = failure.kind === 'formRequired' ? failure.gate : undefined
      if (!gate || !opensDialog({ key: gate.key, supported: gate.supported === true })) return false
      if (!fallbackMayOpen(gatedMove.ref.current)) {
        useUiStore.getState().showToast(`Lead #${lead.number} needs a form to move to ${stage.name}, so it was not moved. Finish the open form, then move it again.`)
        return true
      }
      gatedMove.open({ stage, gateKey: gate.key, expectedVersion, fromStageId })
      return true
    }
    const sent = begin(stage, expectedVersion, fromStageId, { onRefused })
    if (!sent) useUiStore.getState().showToast('This lead is already moving.')
    else sent.catch(() => undefined)
  }

  const submitGated = (form: MoveFormSubmission) =>
    gatedMove.submit(form, (g, f, onRefused) => begin(g.stage, g.expectedVersion, g.fromStageId, { form: f, requestId: g.requestId, onRefused }))

  const moving = leadMove !== null || boardMoving
  const enabled = allowed && !moving && !refreshing && companyId !== null
  const disabledReason = !canEdit || movesDenied ? "You don't have permission to move leads." : moving ? 'This lead is moving.' : refreshing ? 'The lead is being refreshed.' : null
  const unresolved = leadMove?.status === 'unresolved'

  return (
    <div className="space-y-1.5">
      <ApiStagePicker
        boardName={lead.board.name} stageName={lead.stage.name} model={model}
        listStatus={boardsQuery.status} listError={listFailure?.kind === 'error' ? listFailure.message : null} onRetryList={() => void boardsQuery.refetch()}
        enabled={enabled} disabledReason={disabledReason} busyLabel={leadMove?.status === 'pending' ? 'Moving…' : null} onChoose={choose}
      />
      {unresolved && companyId && (
        <div role="status" data-testid="lead-move-unresolved" className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <span>{UNRESOLVED_MESSAGE}</span>
          <button type="button" onClick={() => void moveReconciler.checkNow(companyId, lead.id)} className="rounded-md border border-line px-2 py-0.5 hover:bg-ink/10">Check again</button>
        </div>
      )}
      {gated && companyId && (
        <GatedMoveDialog
          key={`${lead.id}|${gated.stage.id}`} companyId={companyId} gateKey={gated.gateKey} title={dialogTitle(gated.gateKey, gated.stage.name)}
          leadNumber={lead.number} targetName={gated.stage.name} targetKey={gated.stage.key} onCancel={gatedMove.close} onSubmit={submitGated}
        />
      )}
    </div>
  )
}
