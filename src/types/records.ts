/* ------------------------------ Contracts ------------------------------ */
export type ContractKind = 'purchase' | 'assignment' | 'addendum' | 'novation' | 'creative' | 'indemnification' | 'invoice'
export type FieldType = 'text' | 'number' | 'currency' | 'date' | 'signature' | 'initials' | 'checkbox'
export interface TemplateField {
  id: string; name: string; type: FieldType; source: string; required: boolean
  page: number; x: number; y: number; w: number; h: number; signer: string
}
export interface ContractFolder { id: string; name: string }
export interface ContractTemplate {
  id: string; name: string; kind: ContractKind; folderId: string | null; fileName: string | null; pages: number
  fileNameTemplate: string; sellerName: string; maxSellers: 1 | 2 | 3; extraRoles: string[]; showOn: string
  requiresSignature: boolean; movesToUnderContract: boolean; fields: TemplateField[]; needsReview: boolean
  sentCount: number; lastSentAt: number | null; changedAt: number
}
export type SignerStatus = 'pending' | 'sent' | 'viewed' | 'signed' | 'declined'
export type DocStatus = 'draft' | 'out' | 'partial' | 'signed' | 'declined' | 'expired'
export interface Signer { id: string; role: string; name: string; email: string; phone: string; status: SignerStatus; viewedAt: number | null; signedAt: number | null }
export interface ContractDocument {
  id: string; name: string; templateId: string | null; templateName: string; leadId: string | null; sellerName: string; status: DocStatus
  signers: Signer[]; sentAt: number | null; lastActivityAt: number; values: Record<string, string>; audit: { at: number; text: string }[]
}

/* ------------------------------ Tasks ------------------------------ */
export type TaskType = 'task' | 'call' | 'text' | 'email' | 'appointment' | 'automation'
export type RepeatUnit = 'day' | 'week' | 'month'
export type TaskPriority = 'low' | 'normal' | 'high'
export interface TaskRecord {
  id: string; title: string; bold: boolean; italic: boolean; underline: boolean; leadId: string | null; type: TaskType
  dueAt: number | null; assigneeId: string; done: boolean; doneAt: number | null; sync: boolean
  repeat: { every: number; unit: RepeatUnit } | null; priority: TaskPriority; source: 'user' | 'automation'; notes: string; reminderMin: number | null
}
export interface AlertRecord { id: string; kind: 'system' | 'task'; type: string; title: string; subtitle: string; at: number; read: boolean; cleared: boolean }
export type AppointmentSource = 'user' | 'bot' | 'calendar' | 'block'
export interface AppointmentRecord {
  id: string; title: string; leadId: string | null; start: number; end: number; source: AppointmentSource; kind: string
  location: string; notes: string; reminderMin: number | null; cancelled: boolean
}

/* ------------------------------ Contacts ------------------------------ */
export interface ContactOverride {
  name?: string; phone?: string; email?: string; address?: string; status?: string; assignee?: string; tags?: string[]; notes?: string; archived?: boolean
}
export interface ExtraContact {
  id: string; name: string; phone: string; email: string; address: string; city: string; state: string; zip: string; source: string; tags: string[]; notes: string; createdAt: number; archived: boolean
}
export interface SavedContactFilter { id: string; name: string; shared: boolean; criteria: { status?: string; tag?: string; team?: string } }
export interface ContactList { id: string; name: string; search: string; status: string | null }

/* ------------------------------ Directory ------------------------------ */
export type DirectoryCategory = 'buyers' | 'title' | 'attorneys' | 'realtors' | 'photographers' | 'repairs' | 'jv' | 'other' | 'spam' | 'unknown'
export interface DirectoryContact {
  id: string; category: DirectoryCategory; firstName: string; lastName: string; company: string; phone: string; phoneType: 'Mobile' | 'Landline' | 'VoIP' | 'Unknown'
  email: string; website: string; address: string; city: string; county: string; state: string; tags: string[]; notes: string; favorite: boolean
  rank: number; deals: number; closed: number; buyBox: { markets: string[]; minPrice: number; maxPrice: number; types: string[]; optedIn: boolean }
}

/* ------------------------------ Chat / SOPs ------------------------------ */
export interface ChatMessage { id: string; role: 'user' | 'assistant'; text: string; at: number; sopId?: string; vote?: 'up' | 'down' }
export interface ChatThread { id: string; title: string; messages: ChatMessage[]; sharedWithMe: boolean; updatedAt: number }
export type SopCategory = 'Acquisitions' | 'Dispositions' | 'Transaction Coordination' | 'Marketing' | 'Onboarding' | 'Compliance'
export interface Sop { id: string; title: string; category: SopCategory; updatedAt: number; body: string; usedByAtlas: boolean }
