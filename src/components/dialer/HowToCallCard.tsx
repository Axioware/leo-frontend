import { PhoneCall } from 'lucide-react'
import { CardShell } from '@/components/dialer/FormRow'
import { LinesCard } from '@/components/dialer/LinesCard'
import { TriesCard } from '@/components/dialer/TriesCard'
import { VoicemailMessagesCard } from '@/components/dialer/VoicemailMessagesCard'

export function HowToCallCard() {
  return (
    <CardShell icon={PhoneCall} title="How to call" subtitle="Lines, tries and what happens when someone picks up.">
      <p className="text-eyebrow pt-3">Lines</p><LinesCard />
      <p className="text-eyebrow pt-3">Tries</p><TriesCard />
      <p className="text-eyebrow pt-3">Messages</p><VoicemailMessagesCard />
    </CardShell>
  )
}
