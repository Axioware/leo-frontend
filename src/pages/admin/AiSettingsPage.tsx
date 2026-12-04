import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { SettingsLayout } from '@/components/admin/SettingsLayout'
import { MorningPanel, ModelPanel, NotesPanel } from '@/components/ai/AiOtherPanels'
import { BotEditor } from '@/components/ai/BotEditor'
import { BotList } from '@/components/ai/BotList'
import { ReviewsPanel } from '@/components/ai/ReviewsPanel'
import { useAiStore } from '@/stores/ai.store'

const subs = [{ id: 'bot', title: 'Bot', subtitle: 'Texts new leads' }, { id: 'notes', title: 'AI Notes' }, { id: 'reviews', title: 'Manager Analysis' }, { id: 'morning', title: 'Morning Report' }, { id: 'settings', title: 'AI Settings', subtitle: 'Model and master switch' }]

export default function AiSettingsPage() {
  const [params, setParams] = useSearchParams()
  const s = params.get('s')
  const sub = subs.some((x) => x.id === s) ? (s as string) : 'bot'
  const { aiEnabled, bots } = useAiStore()
  const [editing, setEditing] = useState<string | null>(null)
  const bot = bots.find((b) => b.id === editing)
  return (
    <SettingsLayout icon={Sparkles} eyebrow="AI" title="AI Settings" subtitle={aiEnabled ? 'Atlas is on' : 'Atlas is off'} subItems={subs} sub={sub} onSub={(id) => setParams({ s: id }, { replace: true })} maxWidth={780}>
      {!aiEnabled && sub !== 'settings' && <p role="status" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">Atlas AI is off. Turn it on under AI Settings.</p>}
      <div className={aiEnabled || sub === 'settings' ? '' : 'pointer-events-none opacity-50'}>
        {sub === 'bot' && (bot ? <BotEditor key={bot.id} bot={bot} onClose={() => setEditing(null)} /> : <BotList onEdit={setEditing} />)}
        {sub === 'notes' && <NotesPanel />}{sub === 'reviews' && <ReviewsPanel />}{sub === 'morning' && <MorningPanel />}{sub === 'settings' && <ModelPanel />}
      </div>
    </SettingsLayout>
  )
}
