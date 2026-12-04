import { NumbersPanel } from '@/components/settings/NumbersPanel'
import { Blocked, CallFlows, CallsAtOnce, SellersSee, Trust, Voicemail } from '@/components/settings/PhoneOtherPanels'

export default function PhoneSystemTab({ sub }: { sub: string }) {
  switch (sub) {
    case 'sellers-see': return <SellersSee />
    case 'calls-at-once': return <CallsAtOnce />
    case 'call-flows': return <CallFlows />
    case 'trust': return <Trust />
    case 'voicemail': return <Voicemail />
    case 'blocked': return <Blocked />
    default: return <NumbersPanel />
  }
}
