import { format } from 'date-fns'
import type { Lead } from '@/types/crm'
import type { FieldType, TemplateField } from '@/types/records'

/** Deal fields a template field can fill from. */
export const dealFieldOptions = ['seller_name', 'seller_email', 'seller_phone', 'property_full_address', 'purchase_price', 'closing_date', 'earnest_money', 'buyer_name', 'assignment_fee', 'title_company', 'today_date'] as const

export function fillValue(lead: Lead | undefined, key: string): string {
  if (!lead) return ''
  const p = lead.properties[0]
  const money = (n: number | null) => (n == null ? '' : `$${n.toLocaleString('en-US')}`)
  switch (key) {
    case 'seller_name': return lead.name
    case 'seller_email': return lead.contacts[0]?.email ?? ''
    case 'seller_phone': return lead.contacts[0]?.phone ?? ''
    case 'property_full_address': return p ? `${p.address}, ${p.city}, ${p.state} ${p.zip}` : ''
    case 'purchase_price': return money(lead.money.contractPrice ?? lead.money.lastOffer)
    case 'closing_date': return lead.dates.closes ? format(lead.dates.closes, 'MMMM d, yyyy') : ''
    case 'earnest_money': return lead.buyerEmd ? money(lead.buyerEmd) : '$1,000'
    case 'buyer_name': return 'Northwind Acquisitions LLC'
    case 'assignment_fee': return money(lead.money.projFee)
    case 'title_company': return lead.titleCompany ?? ''
    case 'today_date': return format(new Date(2026, 11, 2), 'MMMM d, yyyy')
    default: return ''
  }
}

const f = (n: number, name: string, type: FieldType, source: string, page: number, x: number, y: number, w: number, signer = 'Seller 1'): TemplateField => ({ id: `fld${n}`, name, type, source, required: true, page, x, y, w, h: type === 'signature' ? 5 : 3.2, signer })

/** Fake "detected" field set used when a (never-read) PDF is picked. */
export const detectedFields = (): TemplateField[] => [
  f(1, 'Seller name', 'text', 'seller_name', 0, 14, 18, 38), f(2, 'Property address', 'text', 'property_full_address', 0, 14, 27, 60), f(3, 'Purchase price', 'currency', 'purchase_price', 0, 14, 40, 28),
  f(4, 'Earnest money', 'currency', 'earnest_money', 0, 52, 40, 24), f(5, 'Closing date', 'date', 'closing_date', 1, 14, 22, 30), f(6, 'Seller signature', 'signature', 'Signer: Seller 1', 2, 12, 70, 36),
  f(7, 'Seller 2 signature', 'signature', 'Signer: Seller 2', 2, 12, 80, 36, 'Seller 2'), f(8, 'Company signature', 'signature', 'Signer: Company', 2, 56, 70, 34, 'Company'),
]

export const samplePages: string[][] = [
  ['PURCHASE AND SALE AGREEMENT', 'This agreement is made between the Seller named below and the Buyer, for the property described in Section 1. The parties agree to the terms set out in this document, which is a fake sample for demonstration only.', '1. PROPERTY. The Seller agrees to sell and the Buyer agrees to buy the real property known as the address on this page, together with all fixtures and improvements.', '2. PRICE. The purchase price and earnest money are stated in the spaces provided. Earnest money is held by the title company until closing.'],
  ['3. CLOSING. Closing shall take place on or before the date stated, at a title company chosen by the Buyer. The Seller will deliver possession at closing.', '4. CONDITION. The property is sold as-is. The Buyer may inspect during the inspection period and may cancel for any reason before it ends.', '5. ASSIGNMENT. The Buyer may assign this agreement to another party without the Seller’s consent.', '6. DEFAULT. If either party defaults, the other party may pursue the remedies available under the law of the state.'],
  ['7. ENTIRE AGREEMENT. This is the whole agreement between the parties. Changes must be in writing and signed by both.', '8. SIGNATURES. By signing below, each party agrees to be bound by this agreement. This sample document is fictional and has no legal effect.'],
]
