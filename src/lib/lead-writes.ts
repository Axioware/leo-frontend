/**
 * Writes to one lead that answer the full lead detail (tag PUT/DELETE, expense POST/PATCH/DELETE,
 * Acquisitions and Dispositions PATCH): how their answers reach the cached LeadDetail.
 *
 * The lead's version alone cannot order the answers: an expense write changes neither the lead's nor
 * the deal's version, Dispositions changes only the deal's, and Acquisitions changes the lead's only
 * when a lead column changed [CODE: backend deal_expenses.py, deals/services.py]. So:
 *
 *   - A write that ran alone (no other write to the same lead was in flight at any point while it
 *     was) is in order: its answer becomes the cached lead at once, unless the cache already holds a
 *     higher lead version (an answer must never undo a newer state). If a read of the lead is in
 *     flight, it may have been served before the write, so the lead is read again: the stale read is
 *     cancelled without restoring anything and a fresh one replaces it.
 *   - Writes that overlapped cannot be ordered by their answers, so none of their answers is used:
 *     once the last of them has finished, the lead is read again and the server's lead is shown.
 *     A later answer cannot overwrite that read: every overlapped write has already finished.
 *   - A write that failed or sent nothing still counts as finished. Nothing is retried.
 *
 * The bookkeeping lives per QueryClient and per company and lead; nothing else is touched apart from
 * the company's board views, marked stale after any answered write (cards show tags and figures).
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import type { LeadDetail } from '../types/api/lead.ts'
import { boardKeys } from './board-view.ts'
import { leadKeys } from './lead-detail.ts'

/** The part of a TanStack QueryClient the lead writes use (structural, so it stays testable). */
export interface LeadWriteCache {
  setQueryData: (queryKey: readonly unknown[], updater: (old: LeadDetail | undefined) => LeadDetail | undefined) => unknown
  invalidateQueries: (filters: { queryKey: readonly unknown[]; exact?: boolean }) => Promise<void>
  isFetching: (filters: { queryKey: readonly unknown[]; exact?: boolean }) => number
}

/** One write in flight: finish it exactly once, with the lead it answered or without an answer. */
export interface LeadWrite {
  answered: (lead: LeadDetail) => void
  /** It failed, or sent nothing. */
  abandoned: () => void
}

interface Track { inflight: number; overlapped: boolean }

const registry = new WeakMap<object, Map<string, Track>>()

/**
 * The lead the cache should hold after an in-order write answered `answer`: the answer, unless the
 * cache already has a higher version of the same lead.
 */
export function newerLead(cached: LeadDetail | undefined, answer: LeadDetail): LeadDetail {
  return cached && cached.id === answer.id && cached.version > answer.version ? cached : answer
}

/** Call when a write to the lead is about to be sent (a mutation's onMutate); finish the handle it returns. */
export function beginLeadWrite(client: LeadWriteCache, companyId: string, leadId: string): LeadWrite {
  let tracks = registry.get(client)
  if (!tracks) { tracks = new Map(); registry.set(client, tracks) }
  const key = `${companyId}\u0000${leadId}`
  const track = tracks.get(key) ?? { inflight: 0, overlapped: false }
  tracks.set(key, track)
  track.inflight += 1
  if (track.inflight > 1) track.overlapped = true

  const detailKey = leadKeys.detail(companyId, leadId)
  let finished = false
  const finish = (answer: LeadDetail | null) => {
    if (finished) return
    finished = true
    track.inflight -= 1
    const last = track.inflight === 0
    if (last) tracks.delete(key)
    if (track.overlapped) {
      if (last) {
        void client.invalidateQueries({ queryKey: detailKey, exact: true })
        void client.invalidateQueries({ queryKey: boardKeys.views(companyId) })
      }
      return
    }
    if (answer === null) return
    const reading = client.isFetching({ queryKey: detailKey, exact: true }) > 0
    client.setQueryData(detailKey, (old) => newerLead(old, answer))
    if (reading) void client.invalidateQueries({ queryKey: detailKey, exact: true })
    void client.invalidateQueries({ queryKey: boardKeys.views(companyId) })
  }
  return { answered: (lead) => finish(lead), abandoned: () => finish(null) }
}
