import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoNow } from '@/mocks/now'
import { seedDocuments, seedFolders, seedTemplates } from '@/mocks/records'
import type { ContractDocument, ContractFolder, ContractTemplate } from '@/types/records'

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`

interface ContractsState {
  folders: ContractFolder[]
  templates: ContractTemplate[]
  documents: ContractDocument[]
  addFolder: (name: string) => string
  saveTemplate: (t: ContractTemplate) => void
  deleteTemplates: (ids: string[]) => void
  moveTemplates: (ids: string[], folderId: string | null) => void
  createDocument: (d: Omit<ContractDocument, 'id' | 'lastActivityAt' | 'audit' | 'sentAt'>) => string
  patchDocument: (id: string, fn: (d: ContractDocument) => Partial<ContractDocument>) => void
}

export const blankTemplate = (id: string): ContractTemplate => ({
  id, name: '', kind: 'purchase', folderId: null, fileName: null, pages: 0, fileNameTemplate: '{property_full_address}', sellerName: '', maxSellers: 1, extraRoles: ['Your company, the buyer'],
  showOn: 'Every deal', requiresSignature: true, movesToUnderContract: true, fields: [], needsReview: false, sentCount: 0, lastSentAt: null, changedAt: demoNow(),
})

export const useContractsStore = create<ContractsState>()(
  persist(
    (set) => ({
      folders: seedFolders, templates: seedTemplates, documents: seedDocuments(),
      addFolder: (name) => { const id = uid('fo'); set((s) => ({ folders: [...s.folders, { id, name }] })); return id },
      saveTemplate: (t) => set((s) => ({ templates: s.templates.some((x) => x.id === t.id) ? s.templates.map((x) => (x.id === t.id ? { ...t, changedAt: demoNow() } : x)) : [...s.templates, { ...t, changedAt: demoNow() }] })),
      deleteTemplates: (ids) => set((s) => ({ templates: s.templates.filter((t) => !ids.includes(t.id)) })),
      moveTemplates: (ids, folderId) => set((s) => ({ templates: s.templates.map((t) => (ids.includes(t.id) ? { ...t, folderId } : t)) })),
      createDocument: (d) => {
        const id = uid('cd'); const at = demoNow()
        const doc: ContractDocument = { ...d, id, sentAt: at, lastActivityAt: at, audit: [{ at, text: 'Document generated (simulated)' }, { at: at + 1000, text: 'Queued for signature (simulated). No email or text was sent.' }] }
        set((s) => ({ documents: [doc, ...s.documents], templates: s.templates.map((t) => (t.id === d.templateId ? { ...t, sentCount: t.sentCount + 1, lastSentAt: at } : t)) }))
        return id
      },
      patchDocument: (id, fn) => set((s) => ({ documents: s.documents.map((d) => (d.id === id ? { ...d, ...fn(d) } : d)) })),
    }),
    { name: 'atlas.records.v1.contracts', version: 1 },
  ),
)
