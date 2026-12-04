import { useEffect, useRef } from 'react'
import { Clock, ExternalLink, Grid3x3, UserRound, Voicemail, X } from 'lucide-react'
import { ContactsPanel, KeypadPanel, RecentsPanel, VoicemailPanel } from '@/components/comms/SoftphonePanels'
import { SimulatedBadge } from '@/components/comms/SimulatedBadge'
import { useSimulatedToast } from '@/components/comms/useSimulatedToast'
import { digitsOnly } from '@/lib/phone'
import { formatPhoneInput } from '@/lib/phone'
import { useCommsStore, type SoftphoneTab } from '@/stores/comms.store'
import { cn } from '@/lib/utils'

const tabs: { id: SoftphoneTab; label: string; icon: typeof Clock }[] = [
  { id: 'recents', label: 'Recents', icon: Clock }, { id: 'contacts', label: 'Seller Contacts', icon: UserRound }, { id: 'keypad', label: 'Keypad', icon: Grid3x3 }, { id: 'voicemail', label: 'Voicemail', icon: Voicemail },
]

/** Global softphone popover (simulated). Mounted once in the AppShell. */
export function Softphone() {
  const { open, tab, number } = useCommsStore((s) => s.softphone)
  const { setSoftphone, startCall } = useCommsStore.getState()
  const simulated = useSimulatedToast()
  const ref = useRef<HTMLDivElement>(null)
  const close = () => setSoftphone({ open: false })

  useEffect(() => {
    if (!open) return
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSoftphone({ open: false }) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setSoftphone])

  if (!open) return null
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (tab !== 'keypad' || (e.target as HTMLElement).tagName === 'INPUT') return
    if (/^[0-9*#]$/.test(e.key)) setSoftphone({ number: formatPhoneInput(number + e.key) })
    else if (e.key === 'Backspace') setSoftphone({ number: formatPhoneInput(number.slice(0, -1)) })
    else if (e.key === 'Enter' && digitsOnly(number).length >= 3) startCall({ name: null, phone: number, lineId: 'line-blake', threadId: null, leadId: null, byDialer: false })
  }
  return (
    <div
      ref={ref} tabIndex={-1} role="dialog" aria-label="Softphone" onKeyDown={onKeyDown}
      className="fixed top-14 right-4 z-[60] w-[330px] overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl outline-none max-sm:inset-x-0 max-sm:top-auto max-sm:bottom-0 max-sm:w-auto max-sm:rounded-b-none"
    >
      <header className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <span className="size-2 rounded-full bg-success" aria-hidden /><h2 className="text-sm font-semibold">Phone</h2><SimulatedBadge />
        <button type="button" aria-label="Pop out (simulated)" onClick={() => simulated('pop-out is not available in the demo.')} className="ml-auto rounded p-1 text-muted hover:text-ink"><ExternalLink className="size-4" /></button>
        <button type="button" aria-label="Close softphone" onClick={close} className="rounded p-1 text-muted hover:text-ink"><X className="size-4" /></button>
      </header>
      <div>
        {tab === 'keypad' && <KeypadPanel onClose={close} />}
        {tab === 'recents' && <RecentsPanel />}
        {tab === 'contacts' && <ContactsPanel onClose={close} />}
        {tab === 'voicemail' && <VoicemailPanel />}
      </div>
      <nav aria-label="Softphone tabs" className="grid grid-cols-4 border-t border-line p-1">
        {tabs.map((t) => (
          <button key={t.id} type="button" aria-current={tab === t.id} onClick={() => setSoftphone({ tab: t.id })} className={cn('flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px]', tab === t.id ? 'bg-brand/15 text-brand' : 'text-muted hover:text-ink')}><t.icon className="size-4" aria-hidden />{t.label}</button>
        ))}
      </nav>
    </div>
  )
}
