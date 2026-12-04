import { useState } from 'react'
import { SettingsCard } from '@/components/admin/SettingsCard'
import type { Bot } from '@/types/admin'

/** Canned preview only. No model is called. */
export function TestBot({ bot }: { bot: Bot }) {
  const [i, setI] = useState(0)
  const opener = bot.openers[i % Math.max(bot.openers.length, 1)] ?? ''
  const filled = opener.replace('{first_name}', 'Jamie').replace('{company}', 'Atlas Homes').replace('{address}', '12 Example Ave')
  return (
    <SettingsCard title="Test the bot" description="A canned preview. Nothing is sent and no AI is called.">
      <div className="space-y-2 text-xs"><p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-brand-soft p-3">{filled}</p><p className="ml-auto max-w-[70%] rounded-2xl rounded-br-sm bg-ink/10 p-3">Maybe. What would you offer?</p><p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-brand-soft p-3">Happy to look. When is a good time for a quick call?</p></div>
      <button type="button" onClick={() => setI(i + 1)} className="h-8 rounded-lg border border-line px-3 text-xs">Try another opener</button>
    </SettingsCard>
  )
}
