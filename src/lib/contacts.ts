import { z } from 'zod'
import { leadPhone } from '@/lib/crm'
import { stageById } from '@/mocks/crm/pipelines'
import { DEMO_NOW } from '@/mocks/now'
import type { ContactOverride, ExtraContact } from '@/types/records'
import type { Lead } from '@/types/crm'

export interface ContactRow {
  id: string; leadId: string | null; name: string; phone: string; email: string; address: string; street: string; city: string; state: string; zip: string
  status: string; statusColor: string; assignee: string | null; team: string[]; asking: number | null; lastOffer: number | null; cashMao: number | null; novationMao: number | null
  ucPrice: number | null; assignmentFee: number | null; dealType: string | null; ucDate: number | null; estClose: number | null
  comms: { textOut: number; textIn: number; callOut: number; callIn: number }; lastOut: number | null; lastIn: number | null; created: number; pipelineDays: number
  vendor: string; tags: string[]; notes: string; archived: boolean; hasDeal: boolean; source: string; pipelineId: string
}

const latest = (ts: number[]) => (ts.length ? Math.max(...ts) : null)

export function leadToRow(l: Lead, o: ContactOverride | undefined): ContactRow {
  const stage = stageById(l.stageId)
  const msgs = l.timeline.filter((e) => e.kind === 'message')
  const calls = l.timeline.filter((e) => e.kind === 'call')
  const out = [...msgs, ...calls].filter((e) => (e.kind === 'message' || e.kind === 'call') && e.direction === 'out').map((e) => e.at)
  const inn = [...msgs, ...calls].filter((e) => (e.kind === 'message' || e.kind === 'call') && e.direction === 'in').map((e) => e.at)
  const p = l.properties[0]
  const address = o?.address ?? (p ? `${p.address}, ${p.city}, ${p.state}` : '')
  const assignee = o?.assignee ?? l.ownerIds.acq
  return {
    id: l.id, leadId: l.id, name: o?.name ?? l.name, phone: o?.phone ?? leadPhone(l), email: o?.email ?? l.contacts[0]?.email ?? '', address, street: o?.address ?? p?.address ?? '', city: p?.city ?? '', state: p?.state ?? '', zip: p?.zip ?? '',
    status: o?.status ?? stage?.name ?? '—', statusColor: stage?.color ?? '#64748b', assignee, team: [assignee, l.ownerIds.dispo, l.ownerIds.tc].filter((x): x is string => !!x),
    asking: l.money.asking, lastOffer: l.money.lastOffer, cashMao: l.money.cashMao, novationMao: l.money.novationMao, ucPrice: l.money.contractPrice, assignmentFee: l.money.projFee, dealType: l.dealType,
    ucDate: l.dates.underContractOn, estClose: l.dates.closes,
    comms: { textOut: msgs.filter((m) => m.kind === 'message' && m.direction === 'out').length, textIn: msgs.filter((m) => m.kind === 'message' && m.direction === 'in').length, callOut: calls.filter((c) => c.kind === 'call' && c.direction === 'out').length, callIn: calls.filter((c) => c.kind === 'call' && c.direction === 'in').length },
    lastOut: latest(out), lastIn: latest(inn), created: l.createdAt, pipelineDays: Math.floor((DEMO_NOW.getTime() - l.createdAt) / 86_400_000), vendor: l.vendor,
    tags: o?.tags ?? l.tags, notes: o?.notes ?? l.notes[0]?.text ?? '', archived: o?.archived ?? l.archived, hasDeal: true, source: l.source, pipelineId: stage ? (stage.pipelineId as string) : '',
  }
}

export function extraToRow(x: ExtraContact, o: ContactOverride | undefined): ContactRow {
  return {
    id: x.id, leadId: null, name: o?.name ?? x.name, phone: o?.phone ?? x.phone, email: o?.email ?? x.email, address: o?.address ?? x.address, street: x.address, city: x.city, state: x.state, zip: x.zip, status: o?.status ?? 'No deal yet', statusColor: '#64748b',
    assignee: o?.assignee ?? null, team: o?.assignee ? [o.assignee] : [], asking: null, lastOffer: null, cashMao: null, novationMao: null, ucPrice: null, assignmentFee: null, dealType: null, ucDate: null, estClose: null,
    comms: { textOut: 0, textIn: 0, callOut: 0, callIn: 0 }, lastOut: null, lastIn: null, created: x.createdAt, pipelineDays: Math.floor((DEMO_NOW.getTime() - x.createdAt) / 86_400_000), vendor: 'None',
    tags: o?.tags ?? x.tags, notes: o?.notes ?? x.notes, archived: o?.archived ?? x.archived, hasDeal: false, source: x.source, pipelineId: '',
  }
}

export const nameSchema = z.string().trim().min(1, 'Required')
export const phoneSchema = z.string().trim().refine((v) => v === '' || /^[\d\s()+.-]{7,}$/.test(v), 'Enter a valid phone number')
export const emailSchema = z.string().trim().refine((v) => v === '' || z.email().safeParse(v).success, 'Enter a valid email')
export const newContactSchema = z.object({
  firstName: z.string().trim(), lastName: z.string().trim(), phone: phoneSchema, email: emailSchema, address: z.string(), city: z.string(), state: z.string(), zip: z.string(), source: z.string(), tags: z.array(z.string()), notes: z.string(),
}).refine((v) => v.firstName || v.lastName || v.phone, { message: 'Add a name or a phone number', path: ['firstName'] })
export type NewContactValues = z.infer<typeof newContactSchema>
