import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  seedApiKeys, seedColumnRules, seedDeliveries, seedDrips, seedLeadFilters, seedMetrics, seedMsgTemplates, seedNoteTemplates, seedStageAutomations, seedTaskTemplates, seedTimeRules, seedWebforms, seedWebhooks,
} from '@/mocks/admin'
import { useBlastStore } from '@/stores/blast.store'
import type { ApiKey, ColumnRule, Delivery, Drip, LeadFilter, MsgTemplate, NoteTemplate, StageAutomation, TaskTemplate, TimeRule, Webform, Webhook } from '@/types/admin'

interface Lists {
  msgTemplates: MsgTemplate[]; noteTemplates: NoteTemplate[]; taskTemplates: TaskTemplate[]; drips: Drip[]; stageAutomations: StageAutomation[]; timeRules: TimeRule[]
  leadFilters: LeadFilter[]; webhooks: Webhook[]; deliveries: Delivery[]; apiKeys: ApiKey[]; webforms: Webform[]
}
export type ListKey = keyof Lists
type Item<K extends ListKey> = Lists[K][number]

interface AutomationsState extends Lists {
  columnRules: Record<string, ColumnRule>
  botColumns: string[]
  preDispo: boolean
  metrics: Record<string, string[]>
  overviewOpen: boolean
  upsert: <K extends ListKey>(key: K, item: Item<K>) => void
  remove: (key: ListKey, id: string) => void
  setRule: (stageId: string, p: Partial<ColumnRule>) => void
  set: (p: Partial<Pick<AutomationsState, 'botColumns' | 'preDispo' | 'metrics' | 'overviewOpen'>>) => void
}

export const useAutomationsStore = create<AutomationsState>()(
  persist(
    (set) => ({
      msgTemplates: seedMsgTemplates(), noteTemplates: seedNoteTemplates(), taskTemplates: seedTaskTemplates(), drips: seedDrips(), stageAutomations: seedStageAutomations(), timeRules: seedTimeRules(),
      leadFilters: seedLeadFilters(), webhooks: seedWebhooks(), deliveries: seedDeliveries(), apiKeys: seedApiKeys(), webforms: seedWebforms(),
      columnRules: seedColumnRules(), botColumns: ['a-new', 'm-new'], preDispo: false, metrics: seedMetrics(), overviewOpen: true,
      upsert: (key, item) => set((s) => {
        const list = s[key] as { id: string }[]
        const next = list.some((x) => x.id === (item as { id: string }).id) ? list.map((x) => (x.id === (item as { id: string }).id ? (item as { id: string }) : x)) : [...list, item as { id: string }]
        if (key === 'msgTemplates') { const t = item as MsgTemplate; useBlastStore.getState().saveTemplate({ id: t.id, name: t.name, channel: t.channel === 'sms' ? 'text' : 'email', subject: t.subject, body: t.body.replace(/\{\{(\w+)(\|[^}]*)?\}\}/g, '{{$1}}') }) }
        return { [key]: next } as Partial<AutomationsState>
      }),
      remove: (key, id) => set((s) => ({ [key]: (s[key] as { id: string }[]).filter((x) => x.id !== id) }) as Partial<AutomationsState>),
      setRule: (stageId, p) => set((s) => ({ columnRules: { ...s.columnRules, [stageId]: { ...({ action: 'keep', campaignId: '', askFirst: false } as ColumnRule), ...s.columnRules[stageId], ...p } } })),
      set: (p) => set(p),
    }),
    { name: 'atlas.admin.v1.automations', version: 1 },
  ),
)
