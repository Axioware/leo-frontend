import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { certificationWording, seedImports, seedOptOuts, seedVendors } from '@/mocks/admin'
import type { ImportRecord, Vendor } from '@/types/admin'

export interface BusinessValues {
  legalName: string; dba: string; ein: string; type: string; website: string; complianceEmail: string; hosted: boolean; privacy: string; terms: string; smsTerms: string; leadForm: string
  street: string; city: string; state: string; zip: string; repFirst: string; repLast: string; repEmail: string; repPhone: string; repTitle: string; repPosition: string
}
export const defaultBusiness: BusinessValues = {
  legalName: 'Northwind Acquisitions LLC', dba: 'Atlas Homes', ein: '00-0000000', type: 'LLC', website: 'https://atlas-homes.example.invalid', complianceEmail: 'compliance@example.invalid', hosted: true,
  privacy: 'https://atlas-homes.example.invalid/privacy', terms: 'https://atlas-homes.example.invalid/terms', smsTerms: 'https://atlas-homes.example.invalid/sms', leadForm: 'https://atlas-homes.example.invalid/sell',
  street: '100 Example Street', city: 'Springfield', state: 'TX', zip: '00000', repFirst: 'Alex', repLast: 'Morgan', repEmail: 'alex@example.invalid', repPhone: '(555) 010-0100', repTitle: 'Owner', repPosition: 'Owner',
}
export interface HoursState { days: Record<string, { open: string; close: string; on: boolean }>; tz: string; holidays: string[]; closed: string[] }
const week = Object.fromEntries(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => [d, { open: '08:00', close: '17:00', on: d !== 'Sat' && d !== 'Sun' }]))

interface SettingsState {
  business: BusinessValues
  nameInTexts: string
  hours: HoursState
  links: { bbb: string; google: string }
  website: Record<string, string>
  websiteStatus: number
  vendors: Vendor[]
  tags: { id: string; name: string; color: string }[]
  dealLists: Record<string, string[]>
  calc: { arvPct: number; repairBuffer: number; fee: number }
  contracts: { via: string; legalName: string; buyerName: string; signer: string }
  provider: string | null
  optOuts: { id: string; value: string; at: number; source: string }[]
  imports: ImportRecord[]
  wording: typeof certificationWording
  patch: (p: Partial<Omit<SettingsState, 'patch'>>) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      business: defaultBusiness, nameInTexts: 'Atlas Homes', hours: { days: week, tz: 'America/Los_Angeles', holidays: ['New Year\'s Day', 'Thanksgiving', 'Christmas Day'], closed: [] }, links: { bbb: '', google: '' },
      website: { color: '#3b82f6', headline: 'We buy houses fast', about: 'Atlas Homes buys houses in any condition and closes on your timeline.', phone: '(555) 010-0100', email: 'hello@example.invalid', vendor: 'LeadStream', source: 'Website', gtm: '', pixel: '', domain: '' },
      websiteStatus: 1, vendors: seedVendors(), tags: [{ id: 't1', name: 'Follow up', color: '#3b82f6' }, { id: 't2', name: 'Probate', color: '#a855f7' }, { id: 't3', name: 'Motivated', color: '#22c55e' }],
      dealLists: { 'Deal types': ['Cash MLS', 'Wholesale', 'Novation', 'Creative', 'Flat fee', 'Double close'], 'Dead reasons': ['Not interested', 'Sold elsewhere', 'Wrong number'], 'Cold reasons': ['Stopped responding', 'Timeline too long'], Files: ['Contracts', 'Photos', 'Title', 'Inspection'], 'Deal pages': ['Public deal page', 'Buyer packet'] },
      calc: { arvPct: 70, repairBuffer: 10, fee: 15000 }, contracts: { via: 'Atlas e-sign (built in)', legalName: '', buyerName: '', signer: '' }, provider: null, optOuts: seedOptOuts(), imports: seedImports(), wording: certificationWording,
      patch: (p) => set(p),
    }),
    { name: 'atlas.admin.v1.settings', version: 1 },
  ),
)
