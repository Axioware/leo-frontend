import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { demoNow } from '@/mocks/now'
import { seedBuyerList, seedCampaigns, seedFollowUps, seedMessageTemplates } from '@/mocks/comms'
import { renderMergeFields } from '@/lib/merge-fields'
import { seedDeals } from '@/mocks/comms/deal'
import { buildRecipients, recipientThread } from '@/mocks/comms/responses'
import type { Buyer, Campaign, FollowUp, MessageTemplate, RecipientStatus, TimelineEvent } from '@/types/comms'

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 8)}`
const initialCampaigns = seedCampaigns()
const initialBuyers = seedBuyerList()

/** Renders a campaign body for one buyer so threads show real numbers instead of {{fields}}. */
const renderFor = (body: string, dealId: string, buyer: Buyer | undefined) => renderMergeFields(body, { deal: seedDeals.find((d) => d.id === dealId) ?? null, buyer, repFirstName: 'Dana' })

interface BlastState {
  buyers: Buyer[]
  templates: MessageTemplate[]
  followUps: FollowUp[]
  campaigns: Campaign[]
  threads: Record<string, TimelineEvent[]>
  selectedCampaignId: string | null
  seedBuyers: () => void
  clearBuyers: () => void
  devClear: (what: 'templates' | 'followUps' | 'campaigns') => void
  saveTemplate: (t: Omit<MessageTemplate, 'id'> & { id?: string }) => void
  deleteTemplate: (id: string) => void
  duplicateTemplate: (id: string) => void
  saveFollowUp: (f: Omit<FollowUp, 'id'> & { id?: string }) => string
  deleteFollowUp: (id: string) => void
  createCampaign: (c: { dealId: string; buyerIds: string[]; channel: 'text' | 'email'; subject?: string; body: string; followUpId: string | null }) => string
  selectCampaign: (id: string | null) => void
  setRecipientStatus: (campaignId: string, buyerId: string, status: RecipientStatus) => void
  sendBuyerMessage: (campaignId: string, buyerId: string, body: string) => void
}

export const useBlastStore = create<BlastState>()(
  persist(
    (set, get) => ({
      buyers: initialBuyers, templates: seedMessageTemplates, followUps: seedFollowUps, campaigns: initialCampaigns, selectedCampaignId: null,
      threads: Object.fromEntries(initialCampaigns.flatMap((c) => c.recipients.map((r) => [`${c.id}:${r.buyerId}`, recipientThread(c.id, r.buyerId, renderFor(c.body, c.dealId, initialBuyers.find((b) => b.id === r.buyerId)), c.sentAt, r)] as const))),
      seedBuyers: () => set({ buyers: seedBuyerList() }),
      clearBuyers: () => set({ buyers: [] }),
      devClear: (what) => set(what === 'templates' ? { templates: [] } : what === 'followUps' ? { followUps: [] } : { campaigns: [], threads: {}, selectedCampaignId: null }),
      saveTemplate: (t) => set((s) => ({ templates: t.id && s.templates.some((x) => x.id === t.id) ? s.templates.map((x) => (x.id === t.id ? { ...x, ...t, id: t.id! } : x)) : [...s.templates, { ...t, id: uid('tpl') }] })),
      deleteTemplate: (id) => set((s) => ({ templates: s.templates.filter((t) => t.id !== id) })),
      duplicateTemplate: (id) => set((s) => { const t = s.templates.find((x) => x.id === id); return t ? { templates: [...s.templates, { ...t, id: uid('tpl'), name: `${t.name} (copy)` }] } : s }),
      saveFollowUp: (f) => {
        const id = f.id ?? uid('fu')
        set((s) => ({ followUps: s.followUps.some((x) => x.id === id) ? s.followUps.map((x) => (x.id === id ? { ...f, id } : x)) : [...s.followUps, { ...f, id }] }))
        return id
      },
      deleteFollowUp: (id) => set((s) => ({ followUps: s.followUps.filter((f) => f.id !== id) })),
      createCampaign: (c) => {
        const id = uid('cp')
        const sentAt = demoNow()
        const recipients = buildRecipients(c.buyerIds, sentAt % 9973, sentAt)
        const camp: Campaign = { id, sentAt, ...c, recipients }
        set((s) => ({
          campaigns: [camp, ...s.campaigns], selectedCampaignId: id,
          threads: { ...s.threads, ...Object.fromEntries(recipients.map((r) => [`${id}:${r.buyerId}`, recipientThread(id, r.buyerId, renderFor(c.body, c.dealId, s.buyers.find((b) => b.id === r.buyerId)), sentAt, r)] as const)) },
          buyers: s.buyers.map((b) => (c.buyerIds.includes(b.id) ? { ...b, lastBlastedAt: sentAt } : b)),
        }))
        return id
      },
      selectCampaign: (selectedCampaignId) => set({ selectedCampaignId }),
      setRecipientStatus: (campaignId, buyerId, status) =>
        set((s) => ({ campaigns: s.campaigns.map((c) => (c.id === campaignId ? { ...c, recipients: c.recipients.map((r) => (r.buyerId === buyerId ? { ...r, status } : r)) } : c)) })),
      sendBuyerMessage: (campaignId, buyerId, body) => {
        const key = `${campaignId}:${buyerId}`
        const ev: TimelineEvent = { id: uid('ev'), threadId: key, kind: 'text', at: demoNow(), byId: 'dana', direction: 'out', body, status: 'delivered', auto: false }
        set((s) => ({
          threads: { ...s.threads, [key]: [...(s.threads[key] ?? []), ev] },
          // A reply from the buyer already stopped their follow-ups; a manual message keeps that state.
          campaigns: s.campaigns.map((c) => (c.id === campaignId ? { ...c, recipients: c.recipients.map((r) => (r.buyerId === buyerId ? { ...r, followUp: 'Stopped: replied' } : r)) } : c)),
        }))
        void get
      },
    }),
    { name: 'atlas.blast.v1', version: 2 },
  ),
)
