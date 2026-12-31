/**
 * D2.3b-1: Deal editing (backend apps/leads/views.py LeadAcquisitionsView / LeadDealView).
 *
 *   PATCH /companies/{cid}/leads/{lead_id}/acquisitions/        leads.edit   the Acquisitions Save
 *   PATCH /companies/{cid}/leads/{lead_id}/deals/{deal_id}/     leads.edit   the current Deal (Dispositions)
 *
 * Both answer the full lead detail. Like leads.ts, each function takes the request function to use
 * (apiClient.patch), so every request goes through the one session. Nothing here retries.
 *
 * Relative imports only: this module is also loaded by the Node test runner.
 */
import { leadPath, type LeadPoster } from './leads.ts'
import type { AcquisitionsUpdateRequest, DealUpdateRequest, LeadDetail } from '../../types/api/lead.ts'

export const acquisitionsPath = (companyId: string, leadId: string) => `${leadPath(companyId, leadId)}acquisitions/`
export const dealPath = (companyId: string, leadId: string, dealId: string) => `${leadPath(companyId, leadId)}deals/${encodeURIComponent(dealId)}/`

/** The Acquisitions Save: the lead's and the current Deal's fields together, or nothing. */
export function updateAcquisitions(patch: LeadPoster, companyId: string, leadId: string, request: AcquisitionsUpdateRequest): Promise<LeadDetail> {
  return patch<LeadDetail>(acquisitionsPath(companyId, leadId), request)
}

/** An edit of the current Deal (the Dispositions figures). */
export function updateDeal(patch: LeadPoster, companyId: string, leadId: string, dealId: string, request: DealUpdateRequest): Promise<LeadDetail> {
  return patch<LeadDetail>(dealPath(companyId, leadId, dealId), request)
}
