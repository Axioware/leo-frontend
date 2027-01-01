/**
 * D2.4b-1: putting the company's existing tags on a lead and taking them off (backend
 * apps/leads/views.py LeadTagView, L1b-3).
 *
 *   PUT    /companies/{cid}/leads/{lead_id}/tags/{tag_id}/    addLeadTag     leads.edit
 *   DELETE /companies/{cid}/leads/{lead_id}/tags/{tag_id}/    removeLeadTag  leads.edit
 *
 * Both answer the full lead detail (200). A real change raises the lead's version; a tag already on
 * the lead (add) or not on it (remove) changes nothing and answers the lead as it is. Like leads.ts,
 * each function takes the request function to use (apiClient.put / delete), so every request goes
 * through the one session (token, shared refresh, the single retry after a 401). Nothing here
 * retries: a write is sent once.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { ApiError } from './errors.ts'
import type { LeadDeleter } from './expenses.ts'
import { leadPath, type LeadPoster } from './leads.ts'
import type { LeadDetail } from '../../types/api/lead.ts'

export const leadTagPath = (companyId: string, leadId: string, tagId: string) => `${leadPath(companyId, leadId)}tags/${encodeURIComponent(tagId)}/`

/**
 * The answer must be this lead's detail, with a version and a tag list: anything else is refused
 * (it would replace the cached lead and the version the page's other edits rely on).
 */
export function checkLeadAnswer(data: unknown, leadId: string): LeadDetail {
  const lead = data as Partial<LeadDetail> | null
  const ok = !!lead && typeof lead === 'object' && lead.id === leadId && Number.isInteger(lead.version) && Array.isArray(lead.tags)
    && lead.tags.every((t) => !!t && typeof t === 'object' && typeof t.id === 'string' && typeof t.name === 'string')
  if (!ok) throw new ApiError('The server sent an unexpected answer.', 0, { code: 'unexpected_answer' })
  return lead as LeadDetail
}

/** Puts one of the company's tags on the lead. Resolves with the lead detail. */
export async function addLeadTag(put: LeadPoster, companyId: string, leadId: string, tagId: string): Promise<LeadDetail> {
  return checkLeadAnswer(await put<unknown>(leadTagPath(companyId, leadId, tagId)), leadId)
}

/** Takes a tag off the lead. Resolves with the lead detail. */
export async function removeLeadTag(del: LeadDeleter, companyId: string, leadId: string, tagId: string): Promise<LeadDetail> {
  return checkLeadAnswer(await del<unknown>(leadTagPath(companyId, leadId, tagId)), leadId)
}
