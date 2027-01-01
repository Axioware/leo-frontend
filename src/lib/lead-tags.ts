/**
 * D2.4b-1: the pure logic of the API Lead Detail's tags (the header pills and the "Tags on this
 * deal" picker).
 *
 *   - Tags are the company's (Settings -> Pipelines); the picker only puts existing tags on the lead
 *     and takes them off. Creating a tag is not offered here (the backend reserves it for
 *     settings.pipelines; LEO's rule for the picker is not settled).
 *   - Search is case-insensitive and matches anywhere in the name [LEO].
 *   - A tag's colour is `#rrggbb` or empty; anything else is not used as a colour.
 *   - A tag write answers the full lead; how it reaches the cache (with the other writes to the same
 *     lead) is lib/lead-writes.ts.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { toApiError } from '../services/api/errors.ts'
import type { ApiTag, ApiTagRef } from '../types/api/board.ts'

const HEX = /^#[0-9a-fA-F]{6}$/

/** The pill's colours: a tint of the tag's colour and its outline; null for no (or an unusable) colour. */
export function tagColors(color: string | null | undefined): { backgroundColor: string; borderColor: string } | null {
  if (typeof color !== 'string' || !HEX.test(color)) return null
  return { backgroundColor: `${color}1f`, borderColor: color }
}

/** The picker's options: the company's tags plus any tag on the lead the list doesn't have yet, by name. */
export function tagOptions(catalogue: readonly ApiTagRef[], onLead: readonly ApiTagRef[]): ApiTagRef[] {
  const byId = new Map<string, ApiTagRef>()
  for (const t of catalogue) byId.set(t.id, { id: t.id, name: t.name, color: t.color })
  for (const t of onLead) if (!byId.has(t.id)) byId.set(t.id, { id: t.id, name: t.name, color: t.color })
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.id.localeCompare(b.id))
}

/** Case-insensitive, anywhere in the name; a blank query matches every tag. */
export function searchTags<T extends Pick<ApiTag, 'name'>>(tags: readonly T[], query: string): T[] {
  const q = query.trim().toLocaleLowerCase()
  return q === '' ? [...tags] : tags.filter((t) => t.name.toLocaleLowerCase().includes(q))
}

export interface TagFailure {
  message: string
  /** Read the lead again (its tags may differ from what is shown). */
  reloadLead: boolean
  /** Read the company's tags again (the tag is gone). */
  reloadTags: boolean
}

/** How a failed tag write is reported. Nothing is retried automatically. */
export function classifyTagFailure(error: unknown): TagFailure {
  const e = toApiError(error)
  switch (e.code) {
    case 'tag_not_found':
      return { message: 'This tag no longer exists.', reloadLead: true, reloadTags: true }
    case 'lead_not_found':
      return { message: 'This lead no longer exists or isn’t available to you.', reloadLead: true, reloadTags: false }
    case 'not_authorized':
      return { message: 'You don’t have permission to change tags on this lead.', reloadLead: false, reloadTags: false }
    case 'company_suspended':
      return { message: e.detail, reloadLead: false, reloadTags: false }
    case 'unexpected_answer':
      return { message: 'The server sent an unexpected answer. The lead has been read again.', reloadLead: true, reloadTags: false }
    default:
      break
  }
  if (e.status === 401) return { message: 'Your session has ended. Sign in again to change tags.', reloadLead: false, reloadTags: false }
  if (e.status === 403) return { message: 'You don’t have permission to change tags on this lead.', reloadLead: false, reloadTags: false }
  if (e.status === 404) return { message: 'This lead or tag no longer exists.', reloadLead: true, reloadTags: true }
  // The change may or may not have been made: read the lead to show what the server has.
  if (e.status === 0) return { message: 'The tag change couldn’t be confirmed. Check your connection; the lead has been read again.', reloadLead: true, reloadTags: false }
  if (e.status >= 500) return { message: 'The tag change failed on the server. The lead has been read again.', reloadLead: true, reloadTags: false }
  return { message: e.detail, reloadLead: false, reloadTags: false }
}
