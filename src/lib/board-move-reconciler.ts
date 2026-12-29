/**
 * D2.2b: the follow-up of moves whose outcome is unknown ('unresolved', see board-moves.ts).
 *
 * One reconciler serves the whole tab (stores/boardMoves.store.ts creates it), so it outlives
 * every board page: a page unmounting or mounting again neither loses nor duplicates a follow-up.
 *
 *   - Tracking is per company and lead: at most one follow-up per lead (track() is a no-op for a
 *     lead already tracked), so at most one timer and at most one read in flight per lead.
 *   - Automatic reads after FOLLOW_UP_DELAYS_MS (30 s, then 60 s, then 120 s after the previous one),
 *     then no more automatic reads: Check again (checkNow) remains, and a page reload drops the lock.
 *   - Each read is GET leads/{id}/ only (recheckUnresolved); the move POST is never sent again.
 *     A read that establishes 'moved' or 'changed' ends the follow-up (its timer is cleared) and
 *     reports the outcome; an inconclusive or failed read (404, refusal, no connection) keeps the
 *     lead locked and the next read scheduled.
 *
 * Relative imports only: this module is also loaded by the Node test runner (timers are injected).
 */
import { recheckUnresolved, type MoveAttempt, type MoveEffects, type MoveOutcome } from './board-moves.ts'

/** Waits between the automatic reads of an unresolved move's lead. */
export const FOLLOW_UP_DELAYS_MS: readonly number[] = [30_000, 60_000, 120_000]

/** Runs `run` after `ms`; returns a function that cancels it. */
export type Schedule = (run: () => void, ms: number) => () => void

export interface FollowUpInfo {
  /** The read was asked for (Check again), not automatic. */
  manual: boolean
  /** No automatic read is left (only Check again or a reload). */
  exhausted: boolean
}

export type OnFollowUp = (outcome: MoveOutcome, info: FollowUpInfo) => void

interface Tracked {
  attempt: MoveAttempt
  fx: MoveEffects
  onOutcome: OnFollowUp
  /** The index of the next automatic delay. */
  step: number
  cancel: (() => void) | null
  inFlight: Promise<MoveOutcome> | null
}

export interface MoveReconciler {
  /** Starts following up an unresolved move; false (and nothing scheduled) if the lead is already followed up. */
  track: (attempt: MoveAttempt, fx: MoveEffects, onOutcome: OnFollowUp) => boolean
  /** Reads the lead now (Check again). The read in flight, if any, is shared; null if the lead is not followed up. */
  checkNow: (companyId: string, leadId: string) => Promise<MoveOutcome> | null
  isTracked: (companyId: string, leadId: string) => boolean
  /** Timers currently scheduled (tests). */
  scheduled: () => number
}

const keyOf = (companyId: string, leadId: string) => `${companyId}\n${leadId}`

export function createMoveReconciler({ schedule, delays = FOLLOW_UP_DELAYS_MS }: { schedule: Schedule; delays?: readonly number[] }): MoveReconciler {
  const tracked = new Map<string, Tracked>()

  const arm = (key: string, t: Tracked) => {
    t.cancel?.()
    t.cancel = null
    if (t.step >= delays.length) return
    t.cancel = schedule(() => { t.cancel = null; void run(key, false) }, delays[t.step])
  }

  const run = (key: string, manual: boolean): Promise<MoveOutcome> | null => {
    const t = tracked.get(key)
    if (!t) return null
    if (t.inFlight) return t.inFlight
    t.cancel?.() // a manual read replaces the scheduled one; it is scheduled again if inconclusive
    t.cancel = null
    const read = (async () => {
      let outcome: MoveOutcome
      try {
        outcome = await recheckUnresolved(t.attempt, t.fx)
      } finally {
        t.inFlight = null
      }
      if (outcome.kind !== 'unresolved') {
        tracked.delete(key)
        t.onOutcome(outcome, { manual, exhausted: false })
        return outcome
      }
      if (!manual) t.step += 1
      arm(key, t)
      t.onOutcome(outcome, { manual, exhausted: t.step >= delays.length })
      return outcome
    })()
    t.inFlight = read
    return read
  }

  return {
    track: (attempt, fx, onOutcome) => {
      const key = keyOf(attempt.companyId, attempt.leadId)
      if (tracked.has(key)) return false
      const t: Tracked = { attempt, fx, onOutcome, step: 0, cancel: null, inFlight: null }
      tracked.set(key, t)
      arm(key, t)
      return true
    },
    checkNow: (companyId, leadId) => run(keyOf(companyId, leadId), true),
    isTracked: (companyId, leadId) => tracked.has(keyOf(companyId, leadId)),
    scheduled: () => [...tracked.values()].filter((t) => t.cancel !== null).length,
  }
}
