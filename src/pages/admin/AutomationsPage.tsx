import { Braces, FileInput, Filter, KeyRound, MessageSquareText, Repeat, Workflow, Zap } from 'lucide-react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { SubNavItem } from '@/components/admin/SubNav'
import { SettingsLayout } from '@/components/admin/SettingsLayout'
import { type TabDef } from '@/components/admin/TabStrip'
import { ApiKeysView } from '@/components/automations/ApiKeysView'
import { AutomationsOverview } from '@/components/automations/AutomationsOverview'
import { DripsView } from '@/components/automations/DripsView'
import { LeadFilteringView } from '@/components/automations/LeadFilterList'
import { PipelineAutomationsView } from '@/components/automations/PipelineAutomationsView'
import { TemplatesView } from '@/components/automations/TemplatesView'
import { WebformsView } from '@/components/automations/WebformsView'
import { WebhooksView } from '@/components/automations/WebhooksView'
import { useAutomationsStore } from '@/stores/automations.store'

type Tab = 'overview' | 'templates' | 'drips' | 'pipelines' | 'lead-filtering' | 'webhooks' | 'webforms' | 'api-keys'
const tabs: TabDef<Tab>[] = [
  { id: 'overview', label: 'Overview', icon: Zap }, { id: 'templates', label: 'Templates', icon: MessageSquareText }, { id: 'drips', label: 'Drip Campaigns', icon: Repeat }, { id: 'pipelines', label: 'Pipeline Automations', icon: Workflow },
  { id: 'lead-filtering', label: 'Lead Filtering', icon: Filter }, { id: 'webhooks', label: 'Webhooks', icon: Braces }, { id: 'webforms', label: 'Webform', icon: FileInput }, { id: 'api-keys', label: 'API Keys', icon: KeyRound },
]
const subtitles: Record<Tab, string> = {
  overview: 'A quick read on everything that runs on its own',
  templates: 'Drips, AI follow-up, and reusable templates', drips: 'Timed follow-up, pick the board and stage that starts each campaign, enrollment is automatic',
  pipelines: "What each column sets off, what happens when a card waits, and which columns the reports count", 'lead-filtering': "What Atlas checks about a new lead's property, and where the lead goes when a check fires",
  webhooks: 'Where your landers, zaps, vendors and operations platforms POST', webforms: 'Build a form, share its link, and every fill becomes a lead', 'api-keys': 'Let another system read and update this workspace',
}

export default function AutomationsPage() {
  const { tab: raw } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const msg = useAutomationsStore((s) => s.msgTemplates.length)
  const notes = useAutomationsStore((s) => s.noteTemplates.length)
  const tasks = useAutomationsStore((s) => s.taskTemplates.length)
  if (!tabs.some((t) => t.id === raw)) return <Navigate to="/automations/templates" replace />
  const tab = raw as Tab
  const subs: Partial<Record<Tab, SubNavItem[]>> = {
    templates: [{ id: 'messages', title: 'Messages', subtitle: 'SMS and email templates', right: String(msg) }, { id: 'notes', title: 'Note templates', subtitle: 'Prompts for call notes', right: String(notes) }, { id: 'tasks', title: 'Task templates', subtitle: 'Reusable to-dos', right: String(tasks) }],
    pipelines: [{ id: 'followup', title: 'Seller follow-up' }, { id: 'stages', title: 'Stage automations' }, { id: 'time-rules', title: 'Time-based rules' }, { id: 'pre-dispo', title: 'Pre-operations hold', right: 'Off' }, { id: 'metrics', title: 'Reporting Metrics' }],
  }
  const items = subs[tab]
  const sub = params.get('s') ?? items?.[0].id ?? ''
  const view = tab === 'overview' ? <AutomationsOverview alwaysOpen /> : tab === 'templates' ? <TemplatesView sub={sub} /> : tab === 'drips' ? <DripsView /> : tab === 'pipelines' ? <PipelineAutomationsView sub={sub} /> : tab === 'lead-filtering' ? <LeadFilteringView /> : tab === 'webhooks' ? <WebhooksView /> : tab === 'webforms' ? <WebformsView /> : <ApiKeysView />
  return (
    <SettingsLayout icon={Zap} title="Automations" subtitle={subtitles[tab]} tabs={tabs} tab={tab} onTab={(t) => navigate(`/automations/${t}`)} subItems={items} sub={sub} onSub={(s) => setParams({ s })} maxWidth={tab === 'drips' || tab === 'webhooks' || tab === 'webforms' ? 1100 : 900}>
      {view}
    </SettingsLayout>
  )
}
