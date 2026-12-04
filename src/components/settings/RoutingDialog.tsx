import { useState } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/admin/ToggleRow'
import { useTeamStore } from '@/stores/team.store'
import type { PhoneNumber } from '@/types/admin'

export function RoutingDialog({ n, onSave, onClose }: { n: PhoneNumber; onSave: (p: PhoneNumber) => void; onClose: () => void }) {
  const members = useTeamStore((s) => s.members)
  const [d, setD] = useState(n)
  const sel = (label: string, k: 'ringsFirst' | 'then') => <label className="block space-y-1 text-xs"><span className="text-eyebrow">{label}</span><select aria-label={label} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} className="h-9 w-full rounded-lg border border-line bg-paper px-2">{['Nobody', 'Voicemail', 'Acquisitions rotation', 'Bot', ...members.map((m) => m.name)].map((o) => <option key={o}>{o}</option>)}</select></label>
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose() }}>
      <DialogContent className="sm:max-w-md"><DialogTitle>Edit routing · {n.number}</DialogTitle>
        <div className="space-y-3">
          <label className="block space-y-1 text-xs"><span className="text-eyebrow">Label</span><input aria-label="Label" value={d.label} onChange={(e) => setD({ ...d, label: e.target.value })} className="h-9 w-full rounded-lg border border-line bg-paper px-2.5" /></label>
          {sel('Rings first', 'ringsFirst')}{sel('Then', 'then')}
          <label className="block space-y-1 text-xs"><span className="text-eyebrow">Ring for (seconds)</span><input type="number" min={5} max={60} aria-label="Ring seconds" value={d.ringSeconds} onChange={(e) => setD({ ...d, ringSeconds: Number(e.target.value) })} className="h-9 w-full rounded-lg border border-line bg-paper px-2.5" /></label>
          <label className="flex items-center gap-2 text-xs"><Switch checked={d.records} onChange={(records) => setD({ ...d, records })} label="Record calls" />Record calls</label>
          <div className="flex justify-end gap-2 text-xs"><button type="button" onClick={onClose} className="h-9 rounded-lg border border-line px-3">Cancel</button><button type="button" onClick={() => onSave(d)} className="h-9 rounded-lg bg-brand-strong px-4 text-white">Save routing</button></div>
        </div></DialogContent>
    </Dialog>
  )
}
