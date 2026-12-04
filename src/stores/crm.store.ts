import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoNow } from '@/mocks/now'
import { generateCrmLeads } from '@/mocks/crm/leads'
import { defaultFieldDefs, defaultSections } from '@/mocks/crm/templates'
import { stageById } from '@/mocks/crm/pipelines'
import { personName } from '@/mocks/management/people'
import type {
  Appointment, BoardFilters, Comp, Contact, ContractDoc, CustomFieldDef, CustomSection, EventCategory, EventVariant, FileItem, Lead, Note,
  OwnerRole, SavedFilter, Task, Temperature, TimelineItem, TriageGroup,
} from '@/types/crm'

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`
const roleNames: Record<OwnerRole, string> = { acq: 'acquisitions rep', dispo: 'dispo rep', tc: 'transaction coordinator', underwriter: 'underwriter', manager: 'manager' }

export const sysEvent = (text: string, variant: EventVariant = 'neutral', category: EventCategory = 'other'): TimelineItem => ({ id: uid('ev'), kind: 'system', at: demoNow(), text, variant, category })

function setPath<T extends object>(obj: T, path: string, value: unknown): T {
  const [head, ...rest] = path.split('.')
  const rec = obj as Record<string, unknown>
  return { ...obj, [head]: rest.length ? setPath((rec[head] ?? {}) as object, rest.join('.'), value) : value } as T
}

export interface NewLeadForm {
  firstName: string; lastName?: string; phone?: string; email?: string; address?: string; city?: string; state?: string; zip?: string
  vendor?: string; assignTo?: string; asking?: number | null
}

interface CrmState {
  leads: Lead[]
  savedFilters: SavedFilter[]
  fieldDefs: CustomFieldDef[]
  sections: CustomSection[]
  highlightId: string | null

  patchLead: (id: string, fn: (l: Lead) => Partial<Lead>) => void
  moveLead: (id: string, toStageId: string) => void
  setOwner: (id: string, role: OwnerRole, personId: string | null) => void
  addLead: (form: NewLeadForm) => string
  updateField: (id: string, path: string, value: unknown) => void
  setTemperature: (id: string, t: Temperature) => void
  toggleBot: (id: string) => void
  addTag: (id: string, tag: string) => void
  removeTag: (id: string, tag: string) => void
  addNote: (id: string, note: Omit<Note, 'id' | 'at' | 'pinned'>) => void
  updateNote: (id: string, noteId: string, patch: Partial<Note>) => void
  deleteNote: (id: string, noteId: string) => void
  addTask: (id: string, t: Omit<Task, 'id' | 'done' | 'doneAt'>) => void
  updateTask: (id: string, taskId: string, patch: Partial<Task>) => void
  completeTask: (id: string, taskId: string) => void
  reopenTask: (id: string, taskId: string) => void
  addAppointment: (id: string, a: Omit<Appointment, 'id' | 'status'>) => void
  cancelAppointment: (id: string, apptId: string) => void
  addContact: (id: string, c: Omit<Contact, 'id' | 'primary'>) => void
  addExpense: (id: string, e: { label: string; amount: number }) => void
  removeExpense: (id: string, expId: string) => void
  addRetrade: (id: string, e: { label: string; amount: number }) => void
  removeRetrade: (id: string, rId: string) => void
  addComp: (id: string, c: Omit<Comp, 'id'>) => void
  setDealType: (id: string, t: string | null) => void
  archiveLead: (id: string) => void
  deleteLead: (id: string) => void
  addFile: (id: string, f: Omit<FileItem, 'id' | 'at'>) => void
  addContractDoc: (id: string, d: Omit<ContractDoc, 'id' | 'at'>) => void
  addTimeline: (id: string, item: TimelineItem) => void
  sendMessage: (id: string, m: { channel: 'text' | 'email'; text: string; subject?: string }) => void
  clearOpen: (id: string) => void
  addTriage: (id: string, group: TriageGroup, personId: string, amount?: number | null) => void
  moveTriage: (id: string, from: TriageGroup, entryId: string, to: TriageGroup) => void
  removeTriage: (id: string, group: TriageGroup, entryId: string) => void
  toggleTc: (id: string, itemId: string) => void
  setHighlight: (id: string | null) => void
  saveFilter: (f: Omit<SavedFilter, 'id'>) => void
  deleteFilter: (id: string) => void
  addFieldDef: (d: Omit<CustomFieldDef, 'id'>) => void
  addSection: (name: string) => void
  reorderFieldDefs: (defs: CustomFieldDef[]) => void
  resetDemo: () => void
}

export const emptyFilters = (): BoardFilters => ({ search: '', channels: [], vendors: [], owners: [], teams: [], temps: [], tags: [], dealTypes: [], created: null })

export const useCrmStore = create<CrmState>()(
  persist(
    (set, get) => {
      const patchLead: CrmState['patchLead'] = (id, fn) => set((s) => ({ leads: s.leads.map((l) => (l.id === id ? { ...l, ...fn(l) } : l)) }))
      const pushEvent = (id: string, e: TimelineItem) => patchLead(id, (l) => ({ timeline: [...l.timeline, e] }))
      return {
        leads: generateCrmLeads(),
        savedFilters: [{ id: 'sf1', name: 'Buyer Under Contract', shared: true, board: 'dispo', filters: { ...emptyFilters(), tags: ['Follow up'] } }],
        fieldDefs: defaultFieldDefs,
        sections: defaultSections,
        highlightId: null,

        patchLead,
        moveLead: (id, toStageId) => {
          const stage = stageById(toStageId)
          if (!stage) return
          patchLead(id, (l) => ({
            stageId: toStageId, stageEnteredAt: demoNow(),
            timeline: [...l.timeline, sysEvent(`The lead came in to ${stage.name}.`, stage.name === 'Closed' ? 'success' : 'stage', 'stage')],
          }))
        },
        setOwner: (id, role, personId) =>
          patchLead(id, (l) => ({
            ownerIds: { ...l.ownerIds, [role]: personId },
            timeline: personId ? [...l.timeline, sysEvent(`${personName(personId)} became the ${roleNames[role]}.`, 'person', 'role')] : l.timeline,
          })),
        addLead: (f) => {
          const id = `ld_${String(get().leads.length + 1).padStart(4, '0')}${Math.random().toString(36).slice(2, 4)}`
          const at = demoNow()
          const name = [f.firstName, f.lastName].filter(Boolean).join(' ')
          const tl: TimelineItem[] = [sysEvent('The lead came in to New Leads.', 'stage', 'stage')]
          if (f.assignTo) tl.push(sysEvent(`The lead went to ${personName(f.assignTo)}.`, 'person', 'role'))
          const lead: Lead = {
            ...generateBlank(id, at, name),
            vendor: f.vendor && f.vendor !== 'None' ? f.vendor : 'None', ownerIds: { acq: f.assignTo || null, dispo: null, tc: null, underwriter: null, manager: null },
            contacts: [{ id: uid('c'), name, phone: f.phone ?? '', email: f.email ?? '', role: 'Seller', primary: true }],
            properties: f.address ? [{ id: uid('p'), address: f.address, city: f.city ?? '', state: f.state ?? '', zip: f.zip ?? '', details: {} }] : [],
            money: { ...generateBlank(id, at, name).money, asking: f.asking ?? null }, timeline: tl.map((e) => ({ ...e, at })),
          }
          set((s) => ({ leads: [lead, ...s.leads], highlightId: id }))
          return id
        },
        updateField: (id, path, value) => patchLead(id, (l) => setPath(l, path, value)),
        setTemperature: (id, temperature) => patchLead(id, () => ({ temperature })),
        toggleBot: (id) => patchLead(id, (l) => ({ botOn: !l.botOn, timeline: [...l.timeline, sysEvent(l.botOn ? 'The bot was turned off.' : 'The bot was turned on.', 'automation', 'bot')] })),
        addTag: (id, tag) => patchLead(id, (l) => ({ tags: l.tags.includes(tag) ? l.tags : [...l.tags, tag] })),
        removeTag: (id, tag) => patchLead(id, (l) => ({ tags: l.tags.filter((t) => t !== tag) })),
        addNote: (id, n) => patchLead(id, (l) => ({ notes: [{ ...n, id: uid('n'), at: demoNow(), pinned: false }, ...l.notes] })),
        updateNote: (id, noteId, p) => patchLead(id, (l) => ({ notes: l.notes.map((n) => (n.id === noteId ? { ...n, ...p } : n)) })),
        deleteNote: (id, noteId) => patchLead(id, (l) => ({ notes: l.notes.filter((n) => n.id !== noteId) })),
        addTask: (id, t) => patchLead(id, (l) => ({ tasks: [...l.tasks, { ...t, id: uid('t'), done: false, doneAt: null }] })),
        updateTask: (id, taskId, p) => patchLead(id, (l) => ({ tasks: l.tasks.map((t) => (t.id === taskId ? { ...t, ...p } : t)) })),
        completeTask: (id, taskId) => patchLead(id, (l) => ({ tasks: l.tasks.map((t) => (t.id === taskId ? { ...t, done: true, doneAt: demoNow() } : t)) })),
        reopenTask: (id, taskId) => patchLead(id, (l) => ({ tasks: l.tasks.map((t) => (t.id === taskId ? { ...t, done: false, doneAt: null } : t)) })),
        addAppointment: (id, a) => {
          patchLead(id, (l) => ({ appointments: [...l.appointments, { ...a, id: uid('ap'), status: 'booked' }] }))
          pushEvent(id, sysEvent('A seller appointment was booked.', 'neutral', 'appointment'))
        },
        cancelAppointment: (id, apptId) => patchLead(id, (l) => ({ appointments: l.appointments.map((a) => (a.id === apptId ? { ...a, status: 'cancelled' as const } : a)) })),
        addContact: (id, c) => patchLead(id, (l) => ({ contacts: [...l.contacts, { ...c, id: uid('c'), primary: l.contacts.length === 0 }] })),
        addExpense: (id, e) => patchLead(id, (l) => ({ expenses: [...l.expenses, { ...e, id: uid('x'), date: demoNow() }] })),
        removeExpense: (id, x) => patchLead(id, (l) => ({ expenses: l.expenses.filter((e) => e.id !== x) })),
        addRetrade: (id, e) => patchLead(id, (l) => ({ retrades: [...l.retrades, { ...e, id: uid('r'), date: demoNow() }] })),
        removeRetrade: (id, x) => patchLead(id, (l) => ({ retrades: l.retrades.filter((e) => e.id !== x) })),
        addComp: (id, c) => patchLead(id, (l) => ({ comps: [...l.comps, { ...c, id: uid('cp') }] })),
        setDealType: (id, dealType) => patchLead(id, () => ({ dealType })),
        archiveLead: (id) => patchLead(id, (l) => ({ archived: !l.archived })),
        deleteLead: (id) => set((s) => ({ leads: s.leads.filter((l) => l.id !== id) })),
        addFile: (id, f) => patchLead(id, (l) => ({ files: [...l.files, { ...f, id: uid('f'), at: demoNow() }] })),
        addContractDoc: (id, d) => {
          patchLead(id, (l) => ({ contractDocs: [...l.contractDocs, { ...d, id: uid('cd'), at: demoNow() }] }))
          pushEvent(id, sysEvent(d.kind === 'draft' ? `A draft "${d.name}" was created.` : `External contract "${d.name}" was logged.`, 'contract', 'contract'))
        },
        addTimeline: (id, item) => pushEvent(id, item),
        sendMessage: (id, m) =>
          patchLead(id, (l) => ({
            timeline: [...l.timeline, { id: uid('m'), kind: 'message', at: demoNow(), channel: m.channel, direction: 'out', text: m.text, subject: m.subject, status: 'Sent' }],
            texts: m.channel === 'text' ? l.texts + 1 : l.texts, lastContactAt: demoNow(),
          })),
        clearOpen: (id) => patchLead(id, () => ({ open: false })),
        addTriage: (id, group, personId, amount) => patchLead(id, (l) => ({ triage: { ...l.triage, [group]: [...l.triage[group], { id: uid('tr'), personId, amount: amount ?? null, date: demoNow() }] } })),
        moveTriage: (id, from, entryId, to) =>
          patchLead(id, (l) => {
            const entry = l.triage[from].find((e) => e.id === entryId)
            if (!entry) return {}
            return { triage: { ...l.triage, [from]: l.triage[from].filter((e) => e.id !== entryId), [to]: [...l.triage[to], entry] } }
          }),
        removeTriage: (id, group, entryId) => patchLead(id, (l) => ({ triage: { ...l.triage, [group]: l.triage[group].filter((e) => e.id !== entryId) } })),
        toggleTc: (id, itemId) => patchLead(id, (l) => ({ tcChecklist: l.tcChecklist.map((i) => (i.id === itemId ? { ...i, done: !i.done } : i)) })),
        setHighlight: (highlightId) => set({ highlightId }),
        saveFilter: (f) => set((s) => ({ savedFilters: [...s.savedFilters, { ...f, id: uid('sf') }] })),
        deleteFilter: (id) => set((s) => ({ savedFilters: s.savedFilters.filter((f) => f.id !== id) })),
        addFieldDef: (d) => set((s) => ({ fieldDefs: [...s.fieldDefs, { ...d, id: uid('cf') }] })),
        addSection: (name) => set((s) => ({ sections: [...s.sections, { id: uid('sec'), name, marker: '#64748b' }] })),
        reorderFieldDefs: (fieldDefs) => set({ fieldDefs }),
        resetDemo: () => set({ leads: generateCrmLeads(), fieldDefs: defaultFieldDefs, sections: defaultSections, savedFilters: [], highlightId: null }),
      }
    },
    { name: 'crm-store', version: 1, partialize: (s) => ({ leads: s.leads, savedFilters: s.savedFilters, fieldDefs: s.fieldDefs, sections: s.sections }) },
  ),
)

function generateBlank(id: string, at: number, name: string): Lead {
  return {
    id, createdAt: at, name, source: 'Manual', vendor: 'None', channel: 'Other', campaign: '', tags: [], listingTags: [], temperature: null, stageId: 'a-new', stageEnteredAt: at,
    ownerIds: { acq: null, dispo: null, tc: null, underwriter: null, manager: null }, open: false, afterHours: null, botOn: false, contacts: [], properties: [],
    money: { asking: null, lastOffer: null, arv: null, cashMao: null, rehab: null, novationMao: null, listPrice: null, contractPrice: null, projFee: null, buyerPrice: null, revenue: null, targetFee: null },
    novationHistory: [], dates: { closes: null, underContractOn: null, inspectionEnds: null, emdDue: null, wantsToSell: null }, dealType: null, buyerFunding: null, buyerEmd: null, lender: null, emdHeldBy: null,
    expenses: [], retrades: [], comps: [], payoff: null, ownerLookup: null, tcChecklist: [], customFields: {}, files: [], contractDocs: [], notes: [], tasks: [], appointments: [], timeline: [],
    calls: 0, texts: 0, lastContactAt: null, talkSec: 0, triage: { buyers: [], agents: [], showings: [], offers: [], notInterested: [] }, attribution: null, realtor: null, titleCompany: null, buyer: null, reason: null, archived: false, aiNotes: null,
  }
}
