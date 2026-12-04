import { useState } from 'react'
import { CopyField } from '@/components/admin/CopyField'
import { SettingsCard } from '@/components/admin/SettingsCard'
import { ApiKeyCard } from '@/components/automations/ApiKeyCard'
import { ApiKeyDialog } from '@/components/automations/ApiKeyDialog'
import { useAutomationsStore } from '@/stores/automations.store'
import { useUiStore } from '@/stores/ui.store'
import type { ApiKey } from '@/types/admin'

const curl = `curl https://api.demo.invalid/v1/leads \\\n  -H "X-Atlas-Api-Key: atl_sk_demo_YOURKEY" \\\n  -H "Accept: application/json"`
const mcp = `{\n  "mcpServers": {\n    "atlas": { "url": "https://api.demo.invalid/v1/mcp" }\n  }\n}`

export function ApiKeysView() {
  const keys = useAutomationsStore((s) => s.apiKeys)
  const toast = useUiStore((s) => s.showToast)
  const [dlg, setDlg] = useState<{ open: boolean; editing: ApiKey | null }>({ open: false, editing: null })
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><p className="text-xs text-muted">{keys.length} key{keys.length === 1 ? '' : 's'}. Keys here are fake demo strings.</p><button type="button" onClick={() => setDlg({ open: true, editing: null })} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">New Key</button></div>
      {keys.map((k) => <ApiKeyCard key={k.id} k={k} onEdit={() => setDlg({ open: true, editing: k })} />)}
      <SettingsCard title="How to call it" description="Send the key in a header. Nothing here is a live API.">
        <CopyField label="Base URL" value="https://api.demo.invalid/v1" /><pre className="overflow-x-auto rounded-lg bg-paper p-3 font-mono text-[11px]">{curl}</pre>
        <ul className="list-disc space-y-1 pl-5 text-xs text-muted"><li>100 requests per minute per key.</li><li>Lists use cursor paging.</li><li>Use <code>updated_since</code> to fetch only what changed.</li></ul>
      </SettingsCard>
      <SettingsCard title="Connect an AI assistant via MCP"><CopyField label="MCP address" value="https://api.demo.invalid/v1/mcp" /><pre className="overflow-x-auto rounded-lg bg-paper p-3 font-mono text-[11px]">{mcp}</pre>
        <ul className="list-disc space-y-1 pl-5 text-xs text-muted"><li>It can do what the key can do.</li><li>Its work shows as the key's.</li><li>Or sign in instead.</li></ul><button type="button" onClick={() => toast('Setup guide is not available in the demo.')} className="text-xs text-brand hover:underline">How to set it up →</button></SettingsCard>
      {dlg.open && <ApiKeyDialog key={dlg.editing?.id ?? 'new'} open onOpenChange={(o) => setDlg((d) => ({ ...d, open: o }))} editing={dlg.editing} />}
    </div>
  )
}
