import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { InfoCallout } from '@/components/admin/InfoCallout'
import { SettingsLayout } from '@/components/admin/SettingsLayout'
import { Switch } from '@/components/admin/ToggleRow'
import { notificationTabs } from '@/mocks/admin'
import { useNotificationsStore } from '@/stores/notifications.store'
import { useProfileStore } from '@/stores/profile.store'

export default function NotificationsPage() {
  const events = useNotificationsStore((s) => s.events)
  const toggle = useNotificationsStore((s) => s.toggle)
  const cell = useProfileStore((s) => s.line.cell)
  const [tab, setTab] = useState(notificationTabs[0])
  const rows = events.filter((e) => e.tab === tab)
  const hasCell = cell.trim().length >= 7
  return (
    <SettingsLayout icon={Bell} eyebrow="SETTINGS" title="My Notifications" subtitle="Choose how you hear about each event" tabs={notificationTabs.map((t) => ({ id: t, label: t, badge: events.filter((e) => e.tab === t).length }))} tab={tab} onTab={setTab} maxWidth={900}>
      {!hasCell && <InfoCallout variant="warning">Add your cell number to turn on text alerts. <Link to="/profile?s=line" className="underline">Add it in My Line</Link></InfoCallout>}
      <div className="overflow-x-auto rounded-xl border border-line bg-surface"><table className="w-full text-xs"><thead><tr className="text-thead text-left"><th className="p-3">Event</th><th className="p-3 text-center">In app</th><th className="p-3 text-center">Email</th><th className="p-3 text-center">SMS</th></tr></thead>
        <tbody>{rows.map((e) => (
          <tr key={e.id} className="border-t border-line"><td className="p-3"><p className="font-medium">{e.title}</p><p className="text-muted">{e.description} {e.goesTo}.</p></td>
            {(['app', 'email', 'sms'] as const).map((c) => <td key={c} className="p-3 text-center">{e.channels[c] === null ? <span className="text-muted-2">—</span> : <Switch checked={e.channels[c] === true} onChange={() => toggle(e.id, c)} label={`${e.title} ${c}`} disabled={c === 'sms' && !hasCell} />}</td>)}</tr>
        ))}</tbody></table></div>
    </SettingsLayout>
  )
}
