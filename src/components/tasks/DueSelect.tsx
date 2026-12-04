import { dueOptions, type DueOption } from '@/lib/tasks'

export function DueSelect({ option, onOption, custom, onCustom }: { option: DueOption; onOption: (o: DueOption) => void; custom: string; onCustom: (v: string) => void }) {
  return (
    <span className="flex items-center gap-1.5">
      <select aria-label="Due" value={option} onChange={(e) => onOption(e.target.value as DueOption)} className="h-8 rounded-lg border border-line bg-paper px-2 text-xs">{dueOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      {option === 'custom' && <input type="datetime-local" aria-label="Custom due date" value={custom} onChange={(e) => onCustom(e.target.value)} className="h-8 rounded-lg border border-line bg-paper px-2 text-xs" />}
    </span>
  )
}
