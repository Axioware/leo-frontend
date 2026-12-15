import { tabScrollRef } from '@/lib/tabScroll'
import { Bot, CalendarDays, CheckSquare, ClipboardList, Sparkles, StickyNote, Users } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { AiNotes, AskAssistant } from '@/components/lead/AiAndAsk'
import { Appointments } from '@/components/lead/Appointments'
import { DispoTriage } from '@/components/lead/DispoTriage'
import { LeadTasks } from '@/components/lead/LeadTasks'
import { TeamNotes } from '@/components/lead/TeamNotes'
import { brand } from '@/config/brand'
import { openTasks } from '@/lib/crm'
import { cn } from '@/lib/utils'
import type { Lead } from '@/types/crm'

const subs = [
  { id: 'team', label: 'Team', icon: StickyNote }, { id: 'ai', label: 'AI', icon: Sparkles }, { id: 'appts', label: 'Appts', icon: CalendarDays },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare }, { id: 'chat', label: `Ask ${brand.assistantName}`, icon: Bot }, { id: 'triage', label: 'Operations Triage', icon: Users },
] as const

export function ToolsTab({ lead }: { lead: Lead }) {
  const [params, setParams] = useSearchParams()
  const sub = (subs.find((s) => s.id === params.get('tools'))?.id ?? 'team') as (typeof subs)[number]['id']
  const set = (id: string) => setParams((p) => { p.set('tools', id); return p }, { replace: true })
  const open = openTasks(lead).length
  return (
    <div className="space-y-4">
      <div ref={tabScrollRef} role="tablist" aria-label="Tools" className="flex gap-1 overflow-x-auto border-b border-line">
        {subs.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={sub === s.id} onClick={() => set(s.id)} className={cn('-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium', sub === s.id ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink')}>
            <s.icon className="size-3.5" aria-hidden />{s.label}
            {s.id === 'tasks' && open > 0 && <span className="rounded-full bg-danger px-1.5 text-[10px] text-white">{open}</span>}
          </button>
        ))}
      </div>
      {sub === 'team' && <TeamNotes lead={lead} />}
      {sub === 'ai' && <AiNotes lead={lead} goToTasks={() => set('tasks')} />}
      {sub === 'appts' && <Appointments lead={lead} />}
      {sub === 'tasks' && <LeadTasks lead={lead} />}
      {sub === 'chat' && <AskAssistant lead={lead} />}
      {sub === 'triage' && <DispoTriage lead={lead} />}
      <span className="sr-only"><ClipboardList /></span>
    </div>
  )
}
