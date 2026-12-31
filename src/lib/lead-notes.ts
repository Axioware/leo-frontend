/**
 * D2.4a-1: the pure logic of the API Lead Detail's Team notes (Tools → Team in LEO).
 *
 *   - Notes are plain text, 1 to 10,000 characters after trimming (backend NoteWriteSerializer).
 *   - Pinned notes are shown in their own strip and not repeated in the list below it [LEO]; both
 *     keep the server's order (newest first).
 *   - Adding and pinning need leads.edit; changing the text or deleting also needs the note's
 *     author or an Admin (backend apps/leads/notes.py). The server stays the authority: these rules
 *     only decide which controls are offered.
 *   - Notes have no version: there is no conflict to resolve. A note that vanished is read again.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { ApiError, toApiError } from '../services/api/errors.ts'
import type { LeadNote, LeadNotePage } from '../types/api/lead.ts'

export const NOTE_MAX = 10_000

/** Who is acting, for the UI's gating: the member's id and access level, and whether they hold leads.edit. */
export interface NoteViewer {
  membershipId: string | null
  isAdmin: boolean
  canEdit: boolean
}

export type BodyCheck = { ok: true; body: string } | { ok: false; error: string }

/** The text to send (trimmed), or why it cannot be sent. */
export function checkNoteBody(input: string): BodyCheck {
  const body = input.trim()
  if (body === '') return { ok: false, error: 'Write a note first.' }
  if (body.length > NOTE_MAX) return { ok: false, error: `Notes can be at most ${NOTE_MAX.toLocaleString('en-US')} characters.` }
  return { ok: true, body }
}

/** Adding a note or pinning one: leads.edit. */
export const canAddNotes = (viewer: NoteViewer): boolean => viewer.canEdit
export const canPinNotes = (viewer: NoteViewer): boolean => viewer.canEdit

/** Changing the text or deleting: leads.edit and (the note's author or an Admin). A system note (no author) only an Admin. */
export function canRewriteNote(note: Pick<LeadNote, 'author'>, viewer: NoteViewer): boolean {
  if (!viewer.canEdit) return false
  if (viewer.isAdmin) return true
  return note.author !== null && viewer.membershipId !== null && note.author.membership_id === viewer.membershipId
}

/** The notes of the pages read so far, in the server's order, each once (an insert can shift a note onto the next page). */
export function mergeNotePages(pages: readonly Pick<LeadNotePage, 'results'>[]): LeadNote[] {
  const seen = new Set<string>()
  const out: LeadNote[] = []
  for (const page of pages) {
    for (const note of page.results) {
      if (seen.has(note.id)) continue
      seen.add(note.id)
      out.push(note)
    }
  }
  return out
}

/** The pinned strip and the list below it: each note in exactly one of them, server order kept. */
export function splitPinned(notes: readonly LeadNote[]): { pinned: LeadNote[]; others: LeadNote[] } {
  return { pinned: notes.filter((n) => n.pinned), others: notes.filter((n) => !n.pinned) }
}

/** The author line: the member's name, or "System" for a note with no author. */
export function noteAuthorLabel(note: Pick<LeadNote, 'author'>): string {
  if (note.author === null) return 'System'
  return note.author.name.trim() || 'Unnamed member'
}

/**
 * DRF's own answer for a page past the end is a 404 {"detail": "Invalid page."} with no code. It
 * means "the notes changed since the earlier pages were read" ONLY for a later page: on page one a
 * code-less 404 is an ordinary failure (a missing endpoint, a proxy's page) and must never trigger
 * a reload, or the reload would fail the same way again and again. `laterPage` says which page
 * failed; a later page's code-less 404 is re-labelled `invalid_page`.
 */
export function markInvalidPage(error: unknown, laterPage: boolean): unknown {
  if (!laterPage) return error
  const e = toApiError(error)
  return e.status === 404 && e.code === 'error' ? new ApiError(e.detail, 404, { code: 'invalid_page' }) : error
}

/** A later page past the end (see markInvalidPage): read the notes again from page one. */
export function isInvalidPage(error: unknown): boolean {
  return toApiError(error).code === 'invalid_page'
}

export interface NoteFailure {
  message: string
  /** Read the notes again (the note is gone, or the pages are out of date). */
  reload: boolean
  /** A field error on the text (kept on the form). */
  field?: string
}

function fieldMessage(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    const first = value[0]
    if (typeof first === 'string') return first
    if (first && typeof first === 'object' && typeof (first as { message?: unknown }).message === 'string') return (first as { message: string }).message
  }
  return typeof value === 'string' ? value : undefined
}

/** How a failed note write is reported. The draft is never cleared by a failure. */
export function classifyNoteFailure(error: unknown): NoteFailure {
  const e = toApiError(error)
  switch (e.code) {
    case 'not_note_author':
      return { message: 'Only the note’s author or an Admin can change or delete it.', reload: false }
    case 'note_not_found':
      return { message: 'This note no longer exists. The notes have been reloaded.', reload: true }
    case 'lead_not_found':
      return { message: 'This lead no longer exists or isn’t available to you.', reload: false }
    case 'not_authorized':
      return { message: 'You don’t have permission to change notes on this lead.', reload: false }
    case 'company_suspended':
      return { message: e.detail, reload: false }
    default:
      break
  }
  if (e.status === 400) {
    const field = fieldMessage(e.fields?.body)
    return field ? { message: field, reload: false, field } : { message: e.detail, reload: false }
  }
  if (e.status === 403) return { message: 'You don’t have permission to change notes on this lead.', reload: false }
  if (isInvalidPage(e)) return { message: 'The notes changed. They have been reloaded.', reload: true }
  if (e.status === 0) return { message: e.detail, reload: false }
  return { message: e.detail, reload: false }
}
