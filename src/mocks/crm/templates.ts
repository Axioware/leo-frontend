import type { CustomFieldDef, CustomSection } from '@/types/crm'

export const messageTemplates = [
  { id: 't1', name: 'Intro text', body: 'Hi {first_name}, this is {user_first_name} with Northwind. Do you have a minute to talk about {address}?' },
  { id: 't2', name: 'Follow up', body: 'Hi {first_name}, just following up on our conversation about {address}. Any updates?' },
  { id: 't3', name: 'Offer ready', body: 'Hi {first_name}, I have an offer ready for {address}. When is a good time to walk through it?' },
]
export const mergeValues = ['{first_name}', '{last_name}', '{address}', '{phone}', '{user_first_name}', '{offer}']
export const taskTemplates = ['Follow up on the offer', 'Call {first_name} back', 'Send comps to {first_name}', 'Confirm walkthrough time']
export const docTemplates = [
  { id: 'dt1', name: 'Purchase agreement' },
  { id: 'dt2', name: 'Assignment contract' },
  { id: 'dt3', name: 'Addendum' },
]
export const tcItems = ['Open escrow', 'Order title', 'Collect EMD', 'Schedule inspection', 'Appraisal', 'Final walkthrough', 'Clear to close', 'Record deed']
export const fakeLines = [{ id: 'line1', number: '(555) 010-0100' }, { id: 'line2', number: '(555) 010-0199' }]

export const defaultSections: CustomSection[] = [
  { id: 'main', name: '', marker: null },
  { id: 'dispo', name: 'OPERATIONS', marker: '#3b82f6' },
]
export const defaultFieldDefs: CustomFieldDef[] = [
  { id: 'dealScore', label: 'Deal Score (sales rep)', type: 'number', section: 'main' },
  { id: 'timelineToSell', label: 'Timeline to sell', type: 'select', options: ['ASAP', '30 days', '60 days', '90+ days'], section: 'main' },
  { id: 'askingPrice', label: 'Asking price', type: 'currency', section: 'main', info: "What the seller said they want." },
  { id: 'condition', label: 'Property condition', type: 'select', options: ['Good', 'Fair', 'Poor', 'Needs full rehab'], section: 'main' },
  { id: 'reasonForSelling', label: 'Reason for selling', type: 'text', section: 'main' },
  { id: 'listedRealtor', label: 'Listed with a realtor', type: 'yesno', section: 'main' },
  { id: 'totalLiens', label: 'Total Liens (incl mortgage)', type: 'currency', section: 'main' },
  { id: 'sellerDecision', label: 'Estimated Seller Decision', type: 'date', section: 'main' },
  { id: 'nextStepAcq', label: 'Next Step Sales', type: 'select', options: ['Call back', 'Send offer', 'Schedule walkthrough', 'Wait'], section: 'main' },
  { id: 'followUp', label: 'Follow Up', type: 'date', section: 'main' },
  { id: 'novationMao', label: 'Novation MAO', type: 'currency', section: 'main', info: 'Changes are tracked; use "show the changes".' },
  { id: 'dispoDecision', label: 'Operations Decision', type: 'select', options: ['Assign', 'Novate', 'Hold'], section: 'dispo' },
  { id: 'inspection', label: 'Inspection', type: 'select', options: ['Not scheduled', 'Scheduled', 'Done'], section: 'dispo' },
  { id: 'occupancy', label: 'Occupancy', type: 'select', options: ['Owner', 'Tenant', 'Vacant'], section: 'dispo' },
  { id: 'cashAdvance', label: 'Cash Advance', type: 'currency', section: 'dispo' },
  { id: 'addendum1', label: 'Addendum 1', type: 'text', section: 'dispo' },
]
export const propertyDetailRows = ['Home type', 'Units', 'Occupancy', 'Condition', 'Bedrooms', 'Bathrooms', 'Living area', 'Year built', 'Lot size', 'Stories', 'Basement', 'Garage', 'Pool', 'Parking', 'Heating', 'Cooling', 'Roof', 'Construction', 'Assessed value', 'Assessed year', 'Annual tax', 'HOA', 'Last sold', 'Sold on', 'County', 'Subdivision', 'Zoning', 'Parcel number (APN)']
