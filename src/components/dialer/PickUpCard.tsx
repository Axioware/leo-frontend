import { Hand } from 'lucide-react'
import { CardShell, FormRow } from '@/components/dialer/FormRow'
import { SegmentedControl } from '@/components/ui-shared/SegmentedControl'
import { useDialerStore } from '@/stores/dialer.store'

export function PickUpCard() {
  const afterCall = useDialerStore((s) => s.config.afterCall)
  const setConfig = useDialerStore((s) => s.setConfig)
  return (
    <CardShell icon={Hand} title="When someone picks up">
      <FormRow label="After each call"><SegmentedControl<'wait' | 'auto10'> label="After each call" value={afterCall} onChange={(v) => setConfig({ afterCall: v })} options={[{ value: 'wait', label: 'Wait for me' }, { value: 'auto10', label: 'Continue in 10 seconds' }]} /></FormRow>
    </CardShell>
  )
}
