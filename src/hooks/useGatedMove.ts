import { useRef, useState } from 'react'
import type { GatedSubmitResult } from '@/components/crm/GatedMoveDialog'
import { keepsDialogOpen, type MoveFailure, type MoveOutcome } from '@/lib/board-moves'
import { afterSubmission, newRequestId, type DialogOwner } from '@/lib/move-forms'
import { useUiStore } from '@/stores/ui.store'
import type { MoveFormSubmission } from '@/types/api/lead'

/** Sends the gated move for the open dialog `g` with its form; null when the lead is already moving (nothing is sent). */
export type BeginGatedMove<T> = (g: T, form: MoveFormSubmission, onRefused: (failure: MoveFailure) => boolean) => Promise<MoveOutcome> | null

/**
 * D2.2c, shared by the board page and (D1a-2) the Lead Detail page: the one gated-move dialog of a
 * page and its submission. Its state is mirrored in a ref so asynchronous answers (a fallback, a late
 * submission) decide against the dialog that is open NOW, not the one their closure saw. Every
 * ending of a submission changes the dialog only while it is still that submission's (same request
 * id, afterSubmission): a definite refusal keeps it open with a fresh request id; anything else
 * (moved, changed, unresolved: the attempt keeps its id; refused and reported) closes it.
 */
export function useGatedMove<T extends DialogOwner>() {
  const [gated, setGatedState] = useState<T | null>(null)
  const ref = useRef<T | null>(null)
  const write = (change: (cur: T | null) => T | null) => {
    const next = change(ref.current)
    if (next === ref.current) return
    ref.current = next
    setGatedState(next)
  }
  /** Opens the dialog for a move, with a new request id for its first submission. */
  const open = (move: Omit<T, 'requestId'>) => write(() => ({ ...move, requestId: newRequestId() }) as T)
  const close = () => write(() => null)

  const submit = async (form: MoveFormSubmission, begin: BeginGatedMove<T>): Promise<GatedSubmitResult> => {
    const g = ref.current
    if (!g) return { kind: 'done' }
    const finish = (result: 'done' | 'refused') => write((cur) => afterSubmission(cur, g.requestId, result, newRequestId))
    const sent = begin(g, form, keepsDialogOpen)
    if (!sent) {
      finish('done')
      useUiStore.getState().showToast('This lead is already moving.')
      return { kind: 'done' }
    }
    let outcome: MoveOutcome
    try {
      outcome = await sent
    } catch {
      finish('done')
      return { kind: 'done' }
    }
    if (outcome.kind === 'refused' && keepsDialogOpen(outcome.failure)) {
      // A definite refusal: nothing was stored, so the corrected submission gets a new id.
      finish('refused')
      return { kind: 'refused', errors: outcome.failure.fields ?? {}, message: outcome.failure.message }
    }
    finish('done')
    return { kind: 'done' }
  }

  return { gated, ref, open, close, submit }
}
