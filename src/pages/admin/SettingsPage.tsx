import { lazy, Suspense } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { SettingsLayout } from '@/components/admin/SettingsLayout'
import { defaultSub, settingsSubs, settingsTabs, tabSubtitles, type SettingsTab } from '@/lib/admin-nav'
import { useTeamStore } from '@/stores/team.store'

const tabs = {
  business: lazy(() => import('./settings/BusinessTab')), website: lazy(() => import('./settings/WebsiteTab')), team: lazy(() => import('./settings/TeamTab')), channels: lazy(() => import('./settings/PipelinesTab')),
  pipeline: lazy(() => import('./settings/DealsTab')), 'phone-numbers': lazy(() => import('./settings/PhoneSystemTab')), connections: lazy(() => import('./settings/ConnectionsTab')), compliance: lazy(() => import('./settings/ComplianceTab')),
  billing: lazy(() => import('./settings/BillingTab')), support: lazy(() => import('./settings/SupportTab')),
} satisfies Record<SettingsTab, React.LazyExoticComponent<React.ComponentType<{ sub: string }>>>

export default function SettingsPage({ forceTab }: { forceTab?: SettingsTab }) {
  const { tab: routeTab } = useParams()
  const tab = forceTab ?? routeTab
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { members, invites } = useTeamStore()
  const def = settingsTabs.find((t) => t.id === tab)
  if (!def) return <Navigate to="/settings/business" replace />
  const id = def.id
  const subs = settingsSubs[id]
  const sub = params.get('s') && subs?.some((x) => x.id === params.get('s')) ? (params.get('s') as string) : defaultSub[id]
  const Body = tabs[id]
  const subtitle = id === 'team' ? `${members.length} teammates · ${invites.length} invites pending` : (tabSubtitles[id] ?? 'Your workspace, set up your way')
  return (
    <SettingsLayout icon={Settings} eyebrow="SETTINGS" title={def.label} subtitle={subtitle} tabs={settingsTabs.map((t) => ({ id: t.id, label: t.label, icon: t.icon }))} tab={id} onTab={(t) => navigate(`/settings/${t}`)}
      subItems={subs} sub={sub} onSub={(s) => setParams({ s }, { replace: true })} footer="Signed in to Atlas Homes as Admin" maxWidth={820}>
      <Suspense fallback={<p className="text-xs text-muted">Loading…</p>}><Body sub={sub} /></Suspense>
    </SettingsLayout>
  )
}
