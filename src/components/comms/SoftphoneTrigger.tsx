import { Phone } from 'lucide-react'
import { HeaderIconButton } from '@/components/layout/HeaderIconButton'
import { useCommsStore } from '@/stores/comms.store'

export function SoftphoneTrigger() {
  const open = useCommsStore((s) => s.softphone.open)
  const setSoftphone = useCommsStore((s) => s.setSoftphone)
  return <HeaderIconButton label="Open dial pad" icon={Phone} aria-expanded={open} aria-haspopup="dialog" onClick={() => setSoftphone({ open: !open })} className={open ? 'border-brand text-brand' : ''} />
}
