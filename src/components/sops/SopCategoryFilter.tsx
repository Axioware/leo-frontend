import { sopCategories } from '@/mocks/records'
import { cn } from '@/lib/utils'
import type { SopCategory } from '@/types/records'

/** [INFERRED] category chips. */
export function SopCategoryFilter({ value, onChange }: { value: SopCategory | null; onChange: (c: SopCategory | null) => void }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label="Categories">
      {sopCategories.map((c) => <button key={c} type="button" aria-pressed={value === c} onClick={() => onChange(value === c ? null : c)} className={cn('rounded-full px-2.5 py-1 text-[10.5px]', value === c ? 'bg-brand/20 text-brand' : 'bg-ink/5 text-muted hover:text-ink')}>{c}</button>)}
    </div>
  )
}
