import { Avatar } from '@/components/crm/Avatar'
import { people } from '@/mocks/management/people'

export function AssigneeSelect({ value, onChange, label = 'Assignee' }: { value: string; onChange: (id: string) => void; label?: string }) {
  return (
    <span className="flex items-center gap-1.5"><Avatar id={value} size={22} />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-8 rounded-lg border border-line bg-paper px-2 text-xs">{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></span>
  )
}
