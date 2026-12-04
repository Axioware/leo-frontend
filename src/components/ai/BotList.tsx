import { SettingsCard } from '@/components/admin/SettingsCard'
import { Switch } from '@/components/admin/ToggleRow'
import { useAiStore } from '@/stores/ai.store'
import type { Bot } from '@/types/admin'

export function BotList({ onEdit }: { onEdit: (id: string) => void }) {
  const bots = useAiStore((s) => s.bots)
  const patch = useAiStore((s) => s.patch)
  const add = () => { const b: Bot = { ...bots[0], id: `b${Date.now()}`, name: 'New bot', isDefault: false, on: false }; patch({ bots: [...bots, b] }) }
  return (
    <div className="space-y-3">{bots.map((b) => (
      <SettingsCard key={b.id} title={`${b.name}${b.isDefault ? ' · Default' : ''}`} description={`${b.openers.length} openers · ${b.stages.length} stages · nudges: ${b.nudges}`} right={<span className="flex items-center gap-3 text-xs"><Switch checked={b.on} onChange={(on) => patch({ bots: bots.map((x) => (x.id === b.id ? { ...x, on } : x)) })} label={`${b.name} on`} /><button type="button" onClick={() => onEdit(b.id)} className="rounded-lg border border-line px-3 py-1.5">Edit</button>{!b.isDefault && <button type="button" onClick={() => patch({ bots: bots.filter((x) => x.id !== b.id) })} className="text-danger hover:underline">Delete</button>}</span>}><span /></SettingsCard>
    ))}<button type="button" onClick={add} className="h-9 rounded-lg border border-line px-4 text-xs">Add a bot</button></div>
  )
}
