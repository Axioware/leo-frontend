import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { targetFields } from '@/mocks/admin'
import type { FieldMap } from '@/types/admin'

export function FieldMappingDialog({ open, onOpenChange, fields, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; fields: FieldMap[]; onSave: (f: FieldMap[]) => void }) {
  const [rows, setRows] = useState(fields)
  const patch = (id: string, p: Partial<FieldMap>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)))
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"><DialogTitle>Field mapping</DialogTitle><DialogDescription>Incoming field names and where each one goes.</DialogDescription>
        <table className="w-full text-left text-xs"><caption className="sr-only">Field mapping</caption><thead><tr><th scope="col" className="text-thead p-2">Incoming field</th><th scope="col" className="text-thead p-2">Goes to</th><th scope="col" className="text-thead p-2">Required</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-line"><td className="p-1.5"><input aria-label={`Incoming ${r.target}`} value={r.incoming} onChange={(e) => patch(r.id, { incoming: e.target.value })} className="h-8 w-full rounded-md border border-line bg-paper px-2" /></td>
            <td className="p-1.5"><select aria-label={`Target for ${r.incoming}`} value={r.target} onChange={(e) => patch(r.id, { target: e.target.value })} className="h-8 w-full rounded-md border border-line bg-paper px-1">{targetFields.map((t) => <option key={t}>{t}</option>)}</select></td>
            <td className="p-1.5"><input type="checkbox" aria-label={`${r.incoming} required`} checked={r.required} onChange={(e) => patch(r.id, { required: e.target.checked })} className="accent-[var(--brand-strong)]" /></td></tr>)}</tbody></table>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => onOpenChange(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" onClick={() => { onSave(rows); onOpenChange(false) }} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white">Save mapping</button></div>
      </DialogContent>
    </Dialog>
  )
}
