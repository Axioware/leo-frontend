import { FileText } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

interface TemplatePickerProps { templates: { id: string; name: string; body: string }[]; onPick: (body: string) => void; label?: string }

export function TemplatePicker({ templates, onPick, label = 'Templates' }: TemplatePickerProps) {
  return (
    <Popover>
      <PopoverTrigger className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-[11px] hover:bg-ink/10"><FileText className="size-3.5" aria-hidden />{label}</PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-0 border border-line bg-surface p-1">
        {templates.length === 0 && <p className="px-2 py-2 text-xs text-muted">No templates yet.</p>}
        {templates.map((t) => <button key={t.id} type="button" onClick={() => onPick(t.body)} className="rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5"><span className="block">{t.name}</span><span className="line-clamp-1 text-[10px] text-muted">{t.body}</span></button>)}
      </PopoverContent>
    </Popover>
  )
}
