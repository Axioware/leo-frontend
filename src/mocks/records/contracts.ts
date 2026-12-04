import { DEMO_NOW } from '@/mocks/now'
import type { ContractDocument, DocStatus, Signer, SignerStatus } from '@/types/records'

const D = 86_400_000
const H = 3_600_000
const now = DEMO_NOW.getTime()

const signer = (id: string, role: string, name: string, status: SignerStatus, ago: number): Signer => ({
  id, role, name, email: `${name.split(' ')[0].toLowerCase()}@example.invalid`, phone: '(555) 010-0100', status,
  viewedAt: status === 'viewed' || status === 'signed' ? now - ago * H + 12 * 60_000 : null, signedAt: status === 'signed' ? now - ago * H + 20 * 60_000 : null,
})

interface Seed { id: string; tpl: string; name: string; lead: string; seller: string; status: DocStatus; days: number; s: [SignerStatus, SignerStatus] }
const seeds: Seed[] = [
  { id: 'cd1', tpl: 'Purchase Agreement - Novation', name: 'Purchase Agreement - Novation - 318 Test Lane', lead: 'ld_0127', seller: 'Jamie Rivera', status: 'out', days: 1, s: ['viewed', 'sent'] },
  { id: 'cd2', tpl: 'Assignment of Contract', name: 'Assignment of Contract - 601 Maple Court', lead: 'ld_0128', seller: 'Sky Navarro', status: 'signed', days: 6, s: ['signed', 'signed'] },
  { id: 'cd3', tpl: 'Purchase Agreement - Novation', name: 'Purchase Agreement - Novation - 48 Demo Street', lead: 'ld_0009', seller: 'Rose Almodovar', status: 'partial', days: 3, s: ['signed', 'sent'] },
  { id: 'cd4', tpl: 'Addendum - Extended Close', name: 'Addendum - Extended Close - 7 Placeholder Way', lead: 'ld_0010', seller: 'Norbert Pickett', status: 'declined', days: 8, s: ['sent', 'sent'] },
  { id: 'cd5', tpl: 'Invoice - Assignment Fee', name: 'Invoice - Assignment Fee - 310 Orchard Drive', lead: 'ld_0011', seller: 'Braham Singh', status: 'signed', days: 12, s: ['signed', 'signed'] },
  { id: 'cd6', tpl: 'Purchase Agreement - Novation', name: 'Purchase Agreement - Novation - 55 Cedar Avenue', lead: 'ld_0012', seller: 'Brandon Hughes', status: 'expired', days: 30, s: ['sent', 'sent'] },
  { id: 'cd7', tpl: 'Indemnification Agreement', name: 'Indemnification Agreement - 9 Willow Road', lead: 'ld_0013', seller: 'April Horman', status: 'draft', days: 0, s: ['pending', 'pending'] },
  { id: 'cd8', tpl: 'Addendum - Extended Close', name: 'Addendum - Extended Close - 81 Riverside Place', lead: 'ld_0014', seller: 'Casey Whitlock', status: 'out', days: 2, s: ['sent', 'sent'] },
]

export function seedDocuments(): ContractDocument[] {
  return seeds.map((s) => {
    const sentAt = s.status === 'draft' ? null : now - s.days * D
    const signers = [signer(`${s.id}a`, 'Seller 1', s.seller, s.s[0], s.days * 24 - 2), signer(`${s.id}b`, 'Company', 'Dana Ruiz', s.s[1], s.days * 24 - 3)]
    const audit = sentAt ? [{ at: sentAt, text: 'Document created (simulated)' }, { at: sentAt + 60_000, text: 'Sent for signature (simulated, nothing was sent)' }, ...signers.filter((x) => x.signedAt).map((x) => ({ at: x.signedAt!, text: `${x.name} signed` }))] : [{ at: now, text: 'Draft created' }]
    return { id: s.id, name: s.name, templateId: null, templateName: s.tpl, leadId: s.lead, sellerName: s.seller, status: s.status, signers, sentAt, lastActivityAt: signers.map((x) => x.signedAt ?? x.viewedAt ?? sentAt ?? now).reduce((a, b) => Math.max(a, b)), values: {}, audit }
  })
}
