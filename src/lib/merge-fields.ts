import type { BlastDeal, Buyer } from '@/types/comms'
import { formatMoney } from '@/lib/format'
import { format } from 'date-fns'

export const dealFields = ['deal_address', 'deal_city', 'deal_state', 'deal_zip', 'deal_arv', 'deal_rehab', 'deal_price', 'deal_type', 'deal_link', 'deal_beds', 'deal_baths', 'deal_sqft', 'deal_offers_due', 'deal_page', 'deal_lot'] as const
export const personFields = ['buyer_first_name', 'buyer_company', 'rep_first_name', 'buyer_street', 'buyer_city', 'buyer_county', 'buyer_state'] as const
export const allMergeFields: string[] = [...dealFields, ...personFields]

export interface MergeContext { deal?: BlastDeal | null; buyer?: Pick<Buyer, 'name' | 'company' | 'street' | 'city' | 'county' | 'state'> | null; repFirstName?: string }

/** Map of field name -> fill value for a given context. Custom deal fields use the `cf:` prefix. */
export function fieldValues(ctx: MergeContext): Record<string, string> {
  const d = ctx.deal
  const b = ctx.buyer
  const v: Record<string, string> = {
    deal_address: d?.address ?? '', deal_city: d?.city ?? '', deal_state: d?.state ?? '', deal_zip: d?.zip ?? '', deal_arv: d ? formatMoney(d.arv) : '',
    deal_rehab: d ? formatMoney(d.rehab) : '', deal_price: d ? formatMoney(d.price) : '', deal_type: d?.type ?? '', deal_link: d?.link ?? '',
    deal_beds: d ? String(d.beds) : '', deal_baths: d ? String(d.baths) : '', deal_sqft: d ? d.sqft.toLocaleString('en-US') : '', deal_offers_due: d ? format(d.offersDue, 'MMM d') : '',
    deal_page: d?.page ?? '', deal_lot: d?.lot ?? '', buyer_first_name: b?.name.split(' ')[0] ?? '', buyer_company: b?.company ?? '', rep_first_name: ctx.repFirstName ?? '',
    buyer_street: b?.street ?? '', buyer_city: b?.city ?? '', buyer_county: b?.county ?? '', buyer_state: b?.state ?? '',
  }
  for (const [k, val] of Object.entries(d?.custom ?? {})) v[`cf:${k}`] = val
  return v
}

/** Replaces known {{fields}}; unknown or empty-context fields stay visible so authors notice them. */
export function renderMergeFields(template: string, ctx: MergeContext): string {
  const values = fieldValues(ctx)
  return template.replace(/\{\{\s*([\w:]+)\s*\}\}/g, (whole, key: string) => (key in values && values[key] !== '' ? values[key] : whole))
}

export const mergeChecks = (): { name: string; pass: boolean }[] => {
  const ctx: MergeContext = { deal: { id: 'x', address: '100 Example Lane', city: 'Springfield', state: 'ST', zip: '00000', arv: 300000, rehab: 40000, price: 180000, type: 'Wholesale', beds: 3, baths: 2, sqft: 1500, lot: '0.2 ac', offersDue: 0, link: 'https://example.invalid', page: '', custom: { roof: 'New' } }, repFirstName: 'Hunter' }
  return [
    { name: 'fills known fields', pass: renderMergeFields('{{deal_address}} {{deal_arv}}', ctx) === '100 Example Lane $300,000' },
    { name: 'leaves unknown fields visible', pass: renderMergeFields('{{nope}}', ctx) === '{{nope}}' },
    { name: 'fills custom fields', pass: renderMergeFields('{{cf:roof}}', ctx) === 'New' },
    { name: 'leaves empty-context fields visible', pass: renderMergeFields('{{buyer_first_name}}', ctx) === '{{buyer_first_name}}' },
  ]
}
