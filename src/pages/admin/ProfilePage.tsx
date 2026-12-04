import { useSearchParams } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import { SettingsLayout } from '@/components/admin/SettingsLayout'
import { AppearanceCard } from '@/components/profile/AppearanceCard'
import { ContactCardForm } from '@/components/profile/ContactCardForm'
import { AvailabilityForm, MyLinePanel, ProfileConnections, ReferPanel } from '@/components/profile/OtherProfilePanels'
import { ProfileInfoCard } from '@/components/profile/ProfileInfoCard'
import { PasswordCard, TwoFactorCard } from '@/components/profile/SecurityCards'
import { SignatureEditor } from '@/components/profile/SignatureEditor'
import { useProfileStore } from '@/stores/profile.store'

const tabs = [{ id: 'you', label: 'You' }, { id: 'availability', label: 'Availability' }, { id: 'line', label: 'My Line' }, { id: 'refer', label: 'Refer a Client' }, { id: 'connections', label: 'Connections' }]
type Tab = 'you' | 'availability' | 'line' | 'refer' | 'connections'

export default function ProfilePage() {
  const [params, setParams] = useSearchParams()
  const name = useProfileStore((s) => s.info.name)
  const q = params.get('s')
  const tab = (tabs.some((t) => t.id === q) ? q : 'you') as Tab
  return (
    <SettingsLayout icon={UserRound} eyebrow="PROFILE" title="Profile Settings" subtitle={name} tabs={tabs as { id: Tab; label: string }[]} tab={tab} onTab={(s) => setParams({ s }, { replace: true })} maxWidth={820}>
      {tab === 'you' && <><ProfileInfoCard /><ContactCardForm /><PasswordCard /><TwoFactorCard /><SignatureEditor /><AppearanceCard /></>}
      {tab === 'availability' && <AvailabilityForm />}{tab === 'line' && <MyLinePanel />}{tab === 'refer' && <ReferPanel />}{tab === 'connections' && <ProfileConnections />}
    </SettingsLayout>
  )
}
