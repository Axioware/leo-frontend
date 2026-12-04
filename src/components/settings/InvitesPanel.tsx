import { CopyField } from '@/components/admin/CopyField'
import { useTeamStore } from '@/stores/team.store'
import { useUiStore } from '@/stores/ui.store'

export function InvitesPanel() {
  const invites = useTeamStore((s) => s.invites)
  const remove = useTeamStore((s) => s.removeInvite)
  const toast = useUiStore((s) => s.showToast)
  if (!invites.length) return <p className="rounded-xl border border-dashed border-line p-8 text-center text-xs text-muted">No pending invites.</p>
  return <ul className="space-y-2">{invites.map((i) => <li key={i.id} className="space-y-2 rounded-xl border border-line bg-surface p-3 text-xs"><div className="flex items-center justify-between"><span className="font-medium">{i.email} <span className="text-muted">· {i.roles.join(', ')} · {i.access}</span></span><button type="button" onClick={() => { remove(i.id); toast('Simulated: invite revoked locally.') }} className="text-danger hover:underline">Revoke</button></div><CopyField label="Invite link" value={i.link} /></li>)}</ul>
}
