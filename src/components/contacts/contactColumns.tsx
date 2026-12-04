import { format } from 'date-fns'
import { Avatar } from '@/components/crm/Avatar'
import { ContactInlineCell } from '@/components/contacts/ContactInlineCell'
import type { DataColumn } from '@/components/data-table/DataTable'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { emailSchema, nameSchema, phoneSchema, type ContactRow } from '@/lib/contacts'
import { formatMoney } from '@/lib/format'
import { people } from '@/mocks/management/people'
import { allStages } from '@/mocks/crm/pipelines'
import type { ContactOverride } from '@/types/records'

const dash = <span className="text-muted-2">—</span>
const money = (n: number | null) => (n == null ? dash : formatMoney(n))
const date = (n: number | null) => (n ? format(n, 'MMM d, yyyy') : dash)
const stageOptions = [...new Set(allStages.map((s) => s.name))].map((n) => ({ value: n, label: n }))

export const defaultContactColumns = ['name', 'email', 'address', 'lastOffer', 'ucPrice', 'ucDate', 'estClose', 'status', 'team', 'comms', 'lastOut', 'lastIn', 'created', 'pipelineDays', 'vendor']

export function buildContactColumns(patch: (id: string, p: ContactOverride) => void): DataColumn<ContactRow>[] {
  const sv = (k: DataColumn<ContactRow>['id']) => k
  void sv
  return [
    { id: 'name', header: 'Name', group: 'Contact', cell: (r) => <div><ContactInlineCell label="name" value={r.name} schema={nameSchema} onSave={(name) => patch(r.id, { name })} render={<span className="font-semibold">{r.name}</span>} /><span className="block text-[10.5px] text-muted">{r.phone}</span></div> },
    { id: 'phone', header: 'Phone', group: 'Contact', cell: (r) => <ContactInlineCell label="phone" value={r.phone} schema={phoneSchema} onSave={(phone) => patch(r.id, { phone })} /> },
    { id: 'email', header: 'Email', group: 'Contact', cell: (r) => <ContactInlineCell label="email" value={r.email} schema={emailSchema} onSave={(email) => patch(r.id, { email })} /> },
    { id: 'address', header: 'Property Address', group: 'Property', cell: (r) => <ContactInlineCell label="address" value={r.address} onSave={(address) => patch(r.id, { address })} /> },
    { id: 'street', header: 'Street', group: 'Property', cell: (r) => r.street || dash },
    { id: 'city', header: 'City', group: 'Property', cell: (r) => r.city || dash },
    { id: 'state', header: 'State', group: 'Property', cell: (r) => r.state || dash },
    { id: 'zip', header: 'Zip', group: 'Property', cell: (r) => r.zip || dash },
    { id: 'asking', header: 'Asking Price', group: 'Deal', align: 'right', cell: (r) => money(r.asking) },
    { id: 'lastOffer', header: 'Last Offer', group: 'Deal', align: 'right', cell: (r) => money(r.lastOffer) },
    { id: 'cashMao', header: 'Cash MAO', group: 'Deal', align: 'right', cell: (r) => money(r.cashMao) },
    { id: 'novationMao', header: 'Novation MAO', group: 'Deal', align: 'right', cell: (r) => money(r.novationMao) },
    { id: 'ucPrice', header: 'Under Contract Price', group: 'Deal', align: 'right', cell: (r) => money(r.ucPrice) },
    { id: 'assignmentFee', header: 'Assignment Fee', group: 'Deal', align: 'right', cell: (r) => money(r.assignmentFee) },
    { id: 'dealType', header: 'Deal Type', group: 'Deal', cell: (r) => r.dealType ?? dash },
    { id: 'ucDate', header: 'Under Contract Date', group: 'Deal', cell: (r) => date(r.ucDate) },
    { id: 'estClose', header: 'Est Contract Close', group: 'Deal', cell: (r) => date(r.estClose) },
    { id: 'status', header: 'Status', group: 'Other', cell: (r) => <ContactInlineCell label="status" value={r.status} options={stageOptions} onSave={(status) => patch(r.id, { status })} render={<span className="rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: `${r.statusColor}33`, color: r.statusColor }}>{r.status}</span>} /> },
    { id: 'team', header: 'Team Assigned', group: 'Other', cell: (r) => (r.team.length ? <span className="flex -space-x-1.5">{r.team.map((t) => <Avatar key={t} id={t} size={20} className="ring-2 ring-surface" />)}</span> : dash) },
    { id: 'assignee', header: 'Assignee', group: 'Other', cell: (r) => <ContactInlineCell label="assignee" value={r.assignee ?? ''} options={[{ value: '', label: 'Unassigned' }, ...people.map((p) => ({ value: p.id, label: p.name }))]} onSave={(assignee) => patch(r.id, { assignee })} render={r.assignee ? <Avatar id={r.assignee} size={20} /> : dash} /> },
    { id: 'comms', header: 'Communications', group: 'Other', sortable: false, cell: (r) => (
      <span className="flex gap-2 text-[10.5px] text-muted">{([['Text out', r.comms.textOut], ['Text in', r.comms.textIn], ['Call out', r.comms.callOut], ['Call in', r.comms.callIn]] as const).map(([l, n]) => <Tooltip key={l}><TooltipTrigger render={<span className="cursor-default" />}>{l[0]}{l.split(' ')[1][0]}×{n}</TooltipTrigger><TooltipContent>{l}: {n}</TooltipContent></Tooltip>)}</span>
    ) },
    { id: 'lastOut', header: 'Last Outgoing', group: 'Other', cell: (r) => date(r.lastOut) },
    { id: 'lastIn', header: 'Last Incoming', group: 'Other', cell: (r) => date(r.lastIn) },
    { id: 'created', header: 'Date Created', group: 'Other', cell: (r) => date(r.created) },
    { id: 'pipelineDays', header: 'Pipeline Days', group: 'Other', align: 'right', cell: (r) => r.pipelineDays },
    { id: 'vendor', header: 'Vendor', group: 'Other', cell: (r) => (r.vendor === 'None' ? dash : r.vendor) },
  ]
}

export const contactSortValue = (r: ContactRow, id: string): string | number | null => {
  const v = (r as unknown as Record<string, unknown>)[id]
  if (typeof v === 'string' || typeof v === 'number') return v
  if (id === 'team') return r.team.length
  return null
}
