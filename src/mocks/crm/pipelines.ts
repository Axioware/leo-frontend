import type { Pipeline } from '@/types/crm'

export const stageSwatches = ['#ec4899', '#ef4444', '#f43f5e', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#64748b']

export const pipelines: Pipeline[] = [
  {
    id: 'active', name: 'Active Leads', board: 'acq',
    stages: [
      { id: 'a-new', name: 'New Leads', color: '#ec4899' },
      { id: 'a-discovery', name: 'Discovery', color: '#f59e0b' },
      { id: 'a-contact', name: 'Contact Made', color: '#f97316' },
      { id: 'a-dd', name: 'Due Diligence', color: '#64748b' },
      { id: 'a-offer-ready', name: 'Offer Ready', color: '#84cc16' },
      { id: 'a-offers', name: 'Offers Made', color: '#3b82f6' },
      { id: 'a-uc', name: 'Under Contract', color: '#e5e7eb', showTotal: true },
    ],
  },
  {
    id: 'market', name: 'On Market', board: 'acq',
    stages: [
      { id: 'm-new', name: 'New Leads', color: '#ec4899' },
      { id: 'm-nocontact', name: 'No Contact Made', color: '#f59e0b' },
      { id: 'm-contact', name: 'Contact Made', color: '#f97316' },
    ],
  },
  {
    id: 'cold', name: 'Cold Leads', board: 'acq',
    stages: [
      { id: 'c-unresp', name: 'Unresponsive', color: '#64748b' },
      { id: 'c-nurture', name: 'Nurture', color: '#06b6d4' },
      { id: 'c-responding', name: 'Responding', color: '#22c55e' },
      { id: 'c-resurfaced', name: 'Resurfaced', color: '#a855f7' },
      { id: 'c-offer', name: 'Offer Made Cold', color: '#3b82f6' },
    ],
  },
  {
    id: 'dead', name: 'Dead Leads', board: 'acq',
    stages: [
      { id: 'x-sold', name: 'Sold', color: '#22c55e' },
      { id: 'x-not-selling', name: 'Not Selling', color: '#f59e0b' },
      { id: 'x-dead', name: 'Dead', color: '#ef4444' },
    ],
  },
  {
    id: 'deals', name: 'Deals', board: 'dispo',
    stages: [
      { id: 'd-uc', name: 'Under Contract', color: '#e5e7eb' },
      { id: 'd-agent-needed', name: 'Agent Needed', color: '#f59e0b' },
      { id: 'd-found-agent', name: 'Found Agent', color: '#f97316' },
      { id: 'd-agent-hired', name: 'Agent Hired', color: '#eab308' },
      { id: 'd-marketing', name: 'Marketing / On Market', color: '#06b6d4' },
      { id: 'd-evaluating', name: 'Evaluating Offers', color: '#3b82f6' },
      { id: 'd-accepted', name: 'Accepted Offer / Pending Deposit', color: '#6366f1' },
      { id: 'd-escrow', name: 'In Escrow', color: '#22c55e' },
      { id: 'd-cont-insp', name: 'Contingent (Inspection)', color: '#a855f7' },
      { id: 'd-cont-loan', name: 'Contingent (Loan)', color: '#8b5cf6' },
      { id: 'd-ctc', name: 'Clear To Close', color: '#84cc16' },
      { id: 'd-hold', name: 'On Hold', color: '#64748b' },
      { id: 'd-flip', name: 'Flip/Acquisition', color: '#ec4899' },
      { id: 'd-price-adj', name: 'Pending Price Adjustment', color: '#f43f5e' },
    ],
  },
  {
    id: 'canceled', name: 'Canceled & Stuck', board: 'dispo',
    stages: [
      { id: 'k-canceled', name: 'Canceled', color: '#ef4444' },
      { id: 'k-stuck', name: 'Stuck', color: '#f59e0b' },
    ],
  },
  { id: 'closed', name: 'Closed', board: 'dispo', stages: [{ id: 'z-closed', name: 'Closed', color: '#22c55e' }] },
]

export const allStages = pipelines.flatMap((p) => p.stages.map((s) => ({ ...s, pipelineId: p.id, board: p.board })))
export const stageById = (id: string) => allStages.find((s) => s.id === id)
export const pipelineOfStage = (stageId: string) => pipelines.find((p) => p.stages.some((s) => s.id === stageId))
export const dispoDealStageIds = pipelines.find((p) => p.id === 'deals')!.stages.map((s) => s.id)
export const ucStageIds = ['a-uc', 'd-uc']
/** Stage ids that show up in an Under Contract column on either board. */
export const isUcColumn = (stageId: string) => ucStageIds.includes(stageId)
/** Leads whose stage is in the dispositions "Deals" pipeline also appear in the Acquisitions Under Contract column. */
export const stagesForColumn = (stageId: string): string[] =>
  stageId === 'a-uc' ? ['a-uc', ...dispoDealStageIds] : stageId === 'd-uc' ? ['d-uc', 'a-uc'] : [stageId]

export const dealTypes = ['Cash MLS', 'Wholesale', 'Novation', 'Creative', 'Flat fee', 'Double close', 'Pending / On Hold / Future']
export const listingTagOptions = ['FORECLOSURE', 'FSBO', 'ON MARKET', 'LOW EQUITY', 'ABSENTEE', 'VACANT']
export const leadTagOptions = ['Motivated', 'Follow up', 'Tenant occupied', 'Probate', 'Divorce', 'Repairs needed', 'Referral']
