import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useDirectoryStore } from '@/stores/directory.store'
import { useUiStore } from '@/stores/ui.store'
import type { DirectoryCategory } from '@/types/records'

const headers = ['First Name', 'Last Name', 'Company', 'Phone', 'Email', 'City', 'State']

/** Simulated: the file is never read; mock headers and three fake rows are shown. */
export function ImportCsvDialog({ open, onOpenChange, category }: { open: boolean; onOpenChange: (o: boolean) => void; category: DirectoryCategory }) {
  const add = useDirectoryStore((s) => s.add)
  const toast = useUiStore((s) => s.showToast)
  const [name, setName] = useState('')
  const finish = () => {
    for (let i = 0; i < 3; i++) add({ category, firstName: ['Imogen', 'Kasper', 'Linnea'][i], lastName: 'Imported', company: 'Example Holdings', phone: `(555) 010-${String(8100 + i)}`, phoneType: 'Mobile', email: `import${i}@example.invalid`, website: '', address: '', city: 'Springfield', county: 'Example County', state: 'ST', tags: ['imported'], notes: '', favorite: false })
    toast('Simulated: 3 contacts added locally.'); onOpenChange(false); setName('')
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg"><DialogTitle>Import CSV</DialogTitle><DialogDescription>Pick a file to preview the mapping. Nothing is uploaded or read.</DialogDescription>
        <input type="file" accept=".csv" aria-label="Choose a CSV" onChange={(e) => setName(e.target.files?.[0]?.name ?? '')} className="text-xs" />
        {name && <table className="w-full text-left text-[11px]"><caption className="sr-only">Mapping preview</caption><thead><tr>{headers.map((h) => <th key={h} scope="col" className="text-thead p-1.5">{h}</th>)}</tr></thead><tbody>{[0, 1].map((r) => <tr key={r} className="border-t border-line">{headers.map((h) => <td key={h} className="p-1.5 text-muted">{h === 'State' ? 'ST' : `sample ${r + 1}`}</td>)}</tr>)}</tbody></table>}
        <div className="flex justify-end gap-2"><button type="button" onClick={() => onOpenChange(false)} className="h-9 rounded-lg border border-line px-4 text-xs">Cancel</button><button type="button" disabled={!name} onClick={finish} className="h-9 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-50">Import (simulated)</button></div>
      </DialogContent>
    </Dialog>
  )
}
