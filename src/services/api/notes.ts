/**
 * D2.4a-1: a lead's team notes (backend apps/leads/views.py LeadNoteListView / LeadNoteDetailView).
 *
 *   GET    /companies/{cid}/leads/{lead_id}/notes/?page=N          leads.view
 *   POST   /companies/{cid}/leads/{lead_id}/notes/                 leads.edit
 *   PATCH  /companies/{cid}/leads/{lead_id}/notes/{note_id}/       leads.edit (the text: author or Admin)
 *   DELETE /companies/{cid}/leads/{lead_id}/notes/{note_id}/       leads.edit, author or Admin (204)
 *
 * Note writes answer the note (or nothing), never the lead: they do not change the lead's version.
 * Like leads.ts, each function takes the request function to use (apiClient.get / post / patch /
 * delete), so every request goes through the one session. Nothing here retries; a write is sent once.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import type { BoardGetter } from './boards.ts'
import { ApiError } from './errors.ts'
import type { LeadDeleter } from './expenses.ts'
import { leadPath, type LeadPoster } from './leads.ts'
import { API_PREFIX } from './url.ts'
import type { LeadNote, LeadNotePage, NoteCreateRequest, NoteUpdateRequest } from '../../types/api/lead.ts'

const segment = (value: string) => encodeURIComponent(value)

export const notesPath = (companyId: string, leadId: string) => `${leadPath(companyId, leadId)}notes/`
export const notePath = (companyId: string, leadId: string, noteId: string) => `${notesPath(companyId, leadId)}${segment(noteId)}/`

/**
 * One page of the lead's notes: the first page when `path` is null, otherwise a path returned by
 * nextNotesPath. The answer must be the backend's page shape; anything else is refused.
 */
export async function fetchNotesPage(get: BoardGetter, companyId: string, leadId: string, path: string | null, signal?: AbortSignal): Promise<LeadNotePage> {
  const data = await get<LeadNotePage>(path ?? notesPath(companyId, leadId), signal)
  if (!data || typeof data !== 'object' || !Array.isArray(data.results)) {
    throw new ApiError('The server sent an unexpected answer.', 0, { code: 'unexpected_answer' })
  }
  return data
}

/**
 * The path of the page after `page`, or null when it is the last one.
 *
 * The backend paginates by page number and builds `next` from the request's Host, which a reverse
 * proxy may rewrite: its origin is therefore ignored, never trusted. Only the page number is taken,
 * and only when the link's path is exactly this company's and this lead's notes endpoint and `page`
 * is a positive integer; the path is then rebuilt here, relative to the configured API base (the
 * client adds the origin). Nothing is ever sent to the origin named in the link. Anything else is
 * refused with `unexpected_answer`.
 */
export function nextNotesPath(companyId: string, leadId: string, page: Pick<LeadNotePage, 'next'>): string | null {
  const next: unknown = page.next
  if (next === null || next === undefined || next === '') return null
  const own = notesPath(companyId, leadId)
  let url: URL
  try {
    if (typeof next !== 'string') throw new TypeError('not a string')
    url = new URL(next, 'http://next-link.invalid')
  } catch {
    throw unexpectedLink()
  }
  if (url.pathname !== `${API_PREFIX}${own}`) throw unexpectedLink()
  const pages = url.searchParams.getAll('page')
  if (pages.length !== 1 || !/^[1-9][0-9]{0,8}$/.test(pages[0])) throw unexpectedLink()
  return `${own}?page=${pages[0]}`
}

const unexpectedLink = () => new ApiError('The server sent an unexpected next page link.', 0, { code: 'unexpected_answer' })

/** Adds a note. Only body (and pinned, when given) are sent. */
export function addNote(post: LeadPoster, companyId: string, leadId: string, request: NoteCreateRequest): Promise<LeadNote> {
  const body: NoteCreateRequest = { body: request.body }
  if (request.pinned !== undefined) body.pinned = request.pinned
  return post<LeadNote>(notesPath(companyId, leadId), body)
}

/** Changes a note's text and / or its pin. Only the given keys are sent. */
export function updateNote(patch: LeadPoster, companyId: string, leadId: string, noteId: string, request: NoteUpdateRequest): Promise<LeadNote> {
  const body: NoteUpdateRequest = {}
  if (request.body !== undefined) body.body = request.body
  if (request.pinned !== undefined) body.pinned = request.pinned
  return patch<LeadNote>(notePath(companyId, leadId, noteId), body)
}

/** Deletes a note (the backend answers 204: resolves with nothing). */
export async function deleteNote(del: LeadDeleter, companyId: string, leadId: string, noteId: string): Promise<void> {
  await del<void>(notePath(companyId, leadId, noteId))
}
