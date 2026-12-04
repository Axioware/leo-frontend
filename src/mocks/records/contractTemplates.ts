import { DEMO_NOW } from '@/mocks/now'
import { detectedFields } from '@/mocks/records/contractDocs'
import type { ContractFolder, ContractKind, ContractTemplate } from '@/types/records'

const D = 86_400_000
const now = DEMO_NOW.getTime()

export const kindLabels: Record<ContractKind, string> = {
  purchase: 'Purchase agreement', assignment: 'Assignment', addendum: 'Addendum', novation: 'Novation', creative: 'Creative', indemnification: 'Indemnification', invoice: 'Invoice',
}
export const roleOptions = ['Your company, the buyer', 'The end buyer', 'The realtor', 'The title company', 'The attorney']
export const seedFolders: ContractFolder[] = [{ id: 'fo1', name: 'Acquisitions' }, { id: 'fo2', name: 'Dispositions' }, { id: 'fo3', name: 'Archive (empty)' }]

const t = (p: Partial<ContractTemplate> & Pick<ContractTemplate, 'id' | 'name' | 'kind'>): ContractTemplate => ({
  folderId: 'fo1', fileName: `${p.name.replace(/\s+/g, '-').toLowerCase()}.pdf`, pages: 3, fileNameTemplate: `${p.name} - {property_full_address}`, sellerName: '', maxSellers: 1, extraRoles: ['Your company, the buyer'],
  showOn: 'Every deal', requiresSignature: true, movesToUnderContract: p.kind === 'purchase' || p.kind === 'novation' || p.kind === 'creative', fields: detectedFields(), needsReview: false, sentCount: 0, lastSentAt: null, changedAt: now - 20 * D, ...p,
})

export const seedTemplates: ContractTemplate[] = [
  t({ id: 'tp1', name: 'Purchase Agreement - Cash', kind: 'purchase', fileName: null, pages: 0, fields: [], maxSellers: 2, changedAt: now - 15 * D }),
  t({ id: 'tp2', name: 'Purchase Agreement - Novation', kind: 'novation', maxSellers: 2, sentCount: 12, lastSentAt: now - 4 * D, changedAt: now - 14 * D }),
  t({ id: 'tp3', name: 'Assignment of Contract', kind: 'assignment', folderId: 'fo2', pages: 2, sentCount: 7, lastSentAt: now - 9 * D, extraRoles: ['Your company, the buyer', 'The end buyer'], changedAt: now - 30 * D }),
  t({ id: 'tp4', name: 'Addendum - Extended Close', kind: 'addendum', pages: 1, sentCount: 3, lastSentAt: now - 20 * D, needsReview: true, changedAt: now - 2 * D }),
  t({ id: 'tp5', name: 'Indemnification Agreement', kind: 'indemnification', folderId: 'fo2', pages: 2, sentCount: 1, lastSentAt: now - 40 * D, extraRoles: ['The attorney'], changedAt: now - 60 * D }),
  t({ id: 'tp6', name: 'Invoice - Assignment Fee', kind: 'invoice', folderId: 'fo2', pages: 1, sentCount: 5, lastSentAt: now - 6 * D, requiresSignature: false, fields: [], changedAt: now - 7 * D }),
]
