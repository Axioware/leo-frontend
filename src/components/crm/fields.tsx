import { format } from 'date-fns'
import type { ReactNode } from 'react'
import { Avatar } from '@/components/crm/Avatar'
import { inPipeline, inStage, lastTouch, leadAddress, leadPhone, scheduledClose, shortName, taskDueText, nextTask } from '@/lib/crm'
import { offerPct, profit, projProfit, totalCosts, underMao } from '@/lib/deal-math'
import { formatMoney } from '@/lib/format'
import { stageById } from '@/mocks/crm/pipelines'
import type { Lead } from '@/types/crm'

export interface FieldDef { id: string; label: string; desc: string }
export interface FieldGroup { group: string; fields: FieldDef[] }

const f = (id: string, label: string, desc: string): FieldDef => ({ id, label, desc })

/** Fields available on kanban cards. Ids not rendered by LeadCard are accepted and ignored (inferred, no data yet). */
export const cardFieldGroups: FieldGroup[] = [
  { group: 'Seller', fields: [f('sellerName', 'Seller name', "The seller's name"), f('phone', 'Phone number', "The seller's primary phone"), f('open', 'Open', 'The red badge when the seller spoke last and nobody answered'), f('afterHours', 'After hours', 'A banner when it is outside business hours'), f('localTime', 'Their local time', "The seller's local time")] },
  { group: 'Property', fields: [f('temperature', 'Temperature', 'A glow for hot, warm and cold leads'), f('listingTags', 'Listing tags', 'Foreclosure, FSBO, on market…'), f('specs', 'Beds / baths / sqft / year', 'Basic property facts'), f('propertyType', 'Property type', 'Single family, condo…'), f('county', 'County', 'County of the property'), f('zestimate', 'Zestimate', 'Estimated value from listing data'), f('estValue', 'Est. value', 'Estimated value on file'), f('novationListing', 'Novation Listing Data', 'Listing facts for novation deals'), f('zillow', 'Seller Zillow Link', 'A link to the listing'), f('comps', 'Comps on file', 'How many comps are saved')] },
  { group: 'Money', fields: [f('moneyLine', 'The money line', 'The price that matters for this board'), f('revenue', 'Revenue', 'The assignment fee the buyer accepted'), f('profit', 'Profit', 'The accepted fee, less the costs logged'), f('projFee', 'Proj fee', 'The Under Contract projection'), f('projProfit', 'Proj profit', 'The projected fee, less costs'), f('asking', 'Asking price', 'What the seller wants'), f('arv', 'ARV', 'After repair value'), f('mao', 'MAO', 'Maximum allowable offer'), f('rehab', 'Rehab estimate', 'Estimated repair costs'), f('targetFee', 'Target fee', 'Fee you aim for'), f('listPrice', 'List price', 'The listing price'), f('buyerPrice', 'Buyer price', 'What the buyer pays'), f('expenses', 'Expenses so far', 'Costs logged on the deal')] },
  { group: 'Dates', fields: [f('scheduledClose', 'Scheduled close', 'The scheduled closing date'), f('underContractOn', 'Under contract on', 'The day the contract was signed'), f('inspectionEnds', 'Inspection ends', 'End of the inspection period'), f('emdDue', 'EMD due', 'When earnest money is due'), f('timeframe', "Seller's timeframe", 'When the seller wants to sell')] },
  { group: 'Work', fields: [f('nextTask', 'Next task', 'The next open task and whether it is overdue'), f('activity', 'Calls / texts / last contact', 'Activity counters'), f('talkTime', 'Talk time', 'Total talk time'), f('botCampaign', 'Bot and campaign', 'Whether the bot is on and the campaign'), f('tcProgress', 'TC checklist progress', 'Checklist done count')] },
  { group: 'People', fields: [f('people', 'Sales / operations / TC', 'Owner avatars'), f('underwriter', 'Underwriter', 'The underwriter'), f('managers', 'Managers', 'Managers on the deal'), f('realtor', 'Realtor', 'Listing agent'), f('title', 'Title company', 'Title company'), f('buyerField', 'Buyer', 'The buyer')] },
  { group: 'Deal', fields: [f('created', 'Created + age', 'When the lead was created and how long ago'), f('cameFrom', 'Came from', 'Manual, web form, call or text'), f('vendor', 'Vendor', 'The marketing vendor'), f('tags', 'Tags', 'Lead tags'), f('dealReason', 'Dead / cold / cancelled reason', 'Why it left the pipeline'), f('dealTypeLabel', 'Deal type label', 'Cash MLS, wholesale…'), f('whereDispo', 'Where dispo has it', "Operations' stage"), f('timeInColumn', 'Time in column', 'How long in the current stage')] },
  { group: 'Additional details', fields: [f('cf-condition', 'Property condition', 'Custom field'), f('cf-reason', 'Reason for selling', 'Custom field'), f('cf-realtor', 'Listed with a realtor', 'Custom field'), f('cf-score', 'Deal Score (sales rep)', 'Custom field'), f('cf-inspection', 'Inspection', 'Custom field'), f('cf-addendum', 'Addendum 1', 'Custom field'), f('cf-liens', 'Total Liens (incl mortgage)', 'Custom field'), f('cf-decision', 'Estimated Seller Decision', 'Custom field'), f('cf-next', 'Next Step Sales', 'Custom field'), f('cf-follow', 'Follow Up', 'Custom field'), f('cf-nmao', 'Novation MAO', 'Custom field'), f('cf-occ', 'Occupancy', 'Custom field')] },
]

export interface ColumnDef {
  id: string
  label: string
  desc: string
  category: string
  align?: 'right'
  cell: (l: Lead) => ReactNode
  csv: (l: Lead) => string | number
}

const dash = <span className="text-muted-2">—</span>
const text = (get: (l: Lead) => string | number | null | undefined): Pick<ColumnDef, 'cell' | 'csv'> => ({ cell: (l) => { const v = get(l); return v == null || v === '' ? dash : String(v) }, csv: (l) => get(l) ?? '' })
const money = (get: (l: Lead) => number | null): Pick<ColumnDef, 'cell' | 'csv' | 'align'> => ({ align: 'right', cell: (l) => { const v = get(l); return v == null ? dash : formatMoney(v) }, csv: (l) => get(l) ?? '' })
const date = (get: (l: Lead) => number | null): Pick<ColumnDef, 'cell' | 'csv'> => ({ cell: (l) => { const v = get(l); return v ? format(v, 'MMM d, yyyy') : dash }, csv: (l) => { const v = get(l); return v ? format(v, 'yyyy-MM-dd') : '' } })
const cf = (key: string) => (l: Lead) => { const v = l.customFields[key]; return v == null || v === '' ? null : String(v) }

/** Table columns. `name`, `property` and `stage` are special cells rendered by LeadTable. */
export const columnDefs: ColumnDef[] = [
  { id: 'name', label: 'Name', desc: "The seller's name and phone", category: 'Seller', ...text((l) => l.name) },
  { id: 'property', label: 'Property', desc: 'The property address', category: 'Deal', ...text((l) => leadAddress(l)) },
  { id: 'stage', label: 'Stage', desc: 'The column the deal is in, and the picker that moves it. Hide it and rows lose the inline move.', category: 'Deal', ...text((l) => stageById(l.stageId)?.name) },
  { id: 'dealType', label: 'Deal type', desc: 'Cash, novation, creative, with flat fee and double close', category: 'Deal', ...text((l) => l.dealType) },
  { id: 'vendor', label: 'Vendor', desc: 'The marketing vendor', category: 'Deal', ...text((l) => l.vendor) },
  { id: 'cameFrom', label: 'Came from', desc: 'Manual, web form, call or text', category: 'Deal', ...text((l) => l.source) },
  { id: 'tags', label: 'Tags', desc: 'Lead tags', category: 'Deal', cell: (l) => (l.tags.length ? l.tags.join(', ') : dash), csv: (l) => l.tags.join('; ') },
  { id: 'listingTags', label: 'Listing tags', desc: 'Foreclosure, FSBO, on market…', category: 'Property', cell: (l) => (l.listingTags.length ? l.listingTags.join(', ') : dash), csv: (l) => l.listingTags.join('; ') },
  { id: 'inStage', label: 'In stage', desc: 'How long in the current stage', category: 'Deal', ...text((l) => inStage(l)) },
  { id: 'created', label: 'Created', desc: 'When the lead was created', category: 'Deal', ...date((l) => l.createdAt) },
  { id: 'open', label: 'Open', desc: 'Seller spoke last and nobody answered', category: 'Seller', cell: (l) => (l.open ? <span className="rounded bg-danger px-1.5 py-0.5 text-[9px] font-bold text-white">Open</span> : dash), csv: (l) => (l.open ? 'Open' : '') },
  { id: 'acqRep', label: 'Sales rep', desc: 'The sales rep', category: 'People', cell: (l) => (l.ownerIds.acq ? <span className="flex items-center gap-1.5"><Avatar id={l.ownerIds.acq} size={18} />{shortName(l.ownerIds.acq)}</span> : dash), csv: (l) => shortName(l.ownerIds.acq) },
  { id: 'dispoRep', label: 'Operations rep', desc: 'The operations rep', category: 'People', cell: (l) => (l.ownerIds.dispo ? <span className="flex items-center gap-1.5"><Avatar id={l.ownerIds.dispo} size={18} />{shortName(l.ownerIds.dispo)}</span> : dash), csv: (l) => shortName(l.ownerIds.dispo) },
  { id: 'buyer', label: 'Buyer', desc: 'The buyer', category: 'People', ...text((l) => l.buyer) },
  { id: 'realtor', label: 'Realtor', desc: 'The listing agent', category: 'People', ...text((l) => l.realtor) },
  { id: 'titleCompany', label: 'Title company', desc: 'The title company', category: 'People', ...text((l) => l.titleCompany) },
  { id: 'zestimate', label: 'Zestimate', desc: 'Estimated value from listing data', category: 'Property', ...money((l) => (l.money.arv ? Math.round(l.money.arv * 0.97) : null)) },
  { id: 'asking', label: 'Asking', desc: 'What the seller wants', category: 'Money', ...money((l) => l.money.asking) },
  { id: 'lastOffer', label: 'Last offer', desc: 'The last offer made to the seller', category: 'Money', ...money((l) => l.money.lastOffer) },
  { id: 'arv', label: 'ARV', desc: 'After repair value', category: 'Money', ...money((l) => l.money.arv) },
  { id: 'mao', label: 'MAO', desc: 'With the novation MAO in the tooltip', category: 'Money', ...money((l) => l.money.cashMao) },
  { id: 'rehab', label: 'Rehab estimate', desc: 'Estimated repair costs', category: 'Money', ...money((l) => l.money.rehab) },
  { id: 'targetFee', label: 'Target fee', desc: 'The fee you aim for', category: 'Money', ...money((l) => l.money.targetFee) },
  { id: 'listPrice', label: 'List price', desc: 'The listing price', category: 'Money', ...money((l) => l.money.listPrice) },
  { id: 'buyerPrice', label: 'Buyer price', desc: 'What the buyer pays', category: 'Money', ...money((l) => l.money.buyerPrice) },
  { id: 'contractPrice', label: 'Contract price', desc: 'What the seller signed for', category: 'Money', ...money((l) => l.money.contractPrice) },
  { id: 'expenses', label: 'Expenses so far', desc: 'Costs logged on the deal', category: 'Money', ...money((l) => (l.expenses.length ? totalCosts(l.expenses) : null)) },
  { id: 'projFee', label: 'Proj fee', desc: 'The Under Contract projection, not a fee a buyer has accepted', category: 'Money', ...money((l) => l.money.projFee) },
  { id: 'revenue', label: 'Revenue', desc: 'The assignment fee the buyer accepted', category: 'Money', ...money((l) => l.money.revenue) },
  { id: 'projProfit', label: 'Proj profit', desc: 'The projected fee, less the costs logged', category: 'Money', ...money((l) => projProfit(l.money.projFee, totalCosts(l.expenses))) },
  { id: 'profit', label: 'Profit', desc: 'The accepted fee, less the costs logged', category: 'Money', ...money((l) => profit(l.money.revenue, totalCosts(l.expenses))) },
  { id: 'underMao', label: 'Under MAO', desc: 'Cash MAO minus the contract price', category: 'Money', ...money((l) => underMao(l.money.cashMao, l.money.contractPrice)) },
  { id: 'offerPct', label: 'Offer %', desc: 'Last offer as a share of the Cash MAO (unverified)', category: 'Money', cell: (l) => { const v = offerPct(l.money.lastOffer, l.money.cashMao); return v == null ? dash : `${Math.round(v * 100)}%` }, csv: (l) => offerPct(l.money.lastOffer, l.money.cashMao) ?? '' },
  { id: 'closes', label: 'Closes', desc: 'The scheduled closing date', category: 'Dates', cell: (l) => (l.dates.closes ? scheduledClose(l.dates.closes) : dash), csv: (l) => (l.dates.closes ? format(l.dates.closes, 'yyyy-MM-dd') : '') },
  { id: 'underContractOn', label: 'Under contract on', desc: 'The day the contract was signed', category: 'Dates', ...date((l) => l.dates.underContractOn) },
  { id: 'inspectionEnds', label: 'Inspection ends', desc: 'End of the inspection period', category: 'Dates', ...date((l) => l.dates.inspectionEnds) },
  { id: 'emdDue', label: 'EMD due', desc: 'When earnest money is due', category: 'Dates', ...date((l) => l.dates.emdDue) },
  { id: 'nextTask', label: 'Next task', desc: 'The next open task', category: 'Work', cell: () => null, csv: (l) => nextTask(l)?.text ?? '' },
  { id: 'activity', label: 'Calls/texts', desc: 'Calls, texts and last contact', category: 'Work', cell: (l) => `${l.calls} calls · ${l.texts} texts · ${lastTouch(l)}`, csv: (l) => `${l.calls}/${l.texts}` },
  { id: 'talkTime', label: 'Talk time', desc: 'Total talk time', category: 'Work', ...text((l) => `${Math.round(l.talkSec / 60)}m`) },
  { id: 'botCampaign', label: 'Bot/campaign', desc: 'Bot status and the campaign', category: 'Work', cell: (l) => `${l.botOn ? 'Bot on' : 'Bot off'} · ${l.campaign || '—'}`, csv: (l) => l.campaign },
  { id: 'phone', label: 'Phone', desc: "The seller's phone", category: 'Seller', ...text((l) => leadPhone(l)) },
  { id: 'dealScore', label: 'Deal Score (sales rep)', desc: 'Custom field', category: 'Additional details', ...text(cf('dealScore')) },
  { id: 'condition', label: 'Property condition', desc: 'Custom field', category: 'Additional details', ...text(cf('condition')) },
  { id: 'reasonForSelling', label: 'Reason for selling', desc: 'Custom field', category: 'Additional details', ...text(cf('reasonForSelling')) },
  { id: 'followUp', label: 'Follow Up', desc: 'Custom field', category: 'Additional details', ...text(cf('followUp')) },
  { id: 'age', label: 'In pipeline', desc: 'Age of the lead', category: 'Deal', ...text((l) => inPipeline(l)) },
]
export const columnById = (id: string) => columnDefs.find((c) => c.id === id)
export const columnCategories = ['Property', 'Money', 'Deal', 'Seller', 'Dates', 'Work', 'People', 'Additional details']
export const MAX_COLUMNS = 20
export { taskDueText }
