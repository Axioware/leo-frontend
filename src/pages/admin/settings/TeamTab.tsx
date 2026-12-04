import { DistributionPanel } from '@/components/settings/DistributionPanel'
import { InvitesPanel } from '@/components/settings/InvitesPanel'
import { MembersPanel } from '@/components/settings/MembersPanel'
import { TeamsPanel } from '@/components/settings/TeamsPanel'

export default function TeamTab({ sub }: { sub: string }) {
  return sub === 'teams' ? <TeamsPanel /> : sub === 'distribution' ? <DistributionPanel /> : sub === 'invites' ? <InvitesPanel /> : <MembersPanel />
}
