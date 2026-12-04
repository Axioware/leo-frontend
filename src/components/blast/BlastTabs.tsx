import { SubTabs } from '@/components/management/SubTabs'

export type BlastTab = 'send' | 'responses' | 'templates' | 'followups'

export function BlastTabs({ value, onChange }: { value: BlastTab; onChange: (t: BlastTab) => void }) {
  return <SubTabs<BlastTab> label="Buyer Blast sections" value={value} onChange={onChange} tabs={[{ value: 'send', label: 'Send a Blast' }, { value: 'responses', label: 'Responses' }, { value: 'templates', label: 'Templates' }, { value: 'followups', label: 'Follow-ups' }]} />
}
