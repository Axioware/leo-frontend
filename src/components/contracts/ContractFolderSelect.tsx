import { useContractsStore } from '@/stores/contracts.store'

export function ContractFolderSelect({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const folders = useContractsStore((s) => s.folders)
  const templates = useContractsStore((s) => s.templates)
  return (
    <select aria-label="Folder" value={value ?? ''} onChange={(e) => onChange(e.target.value || null)} className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm font-medium">
      <option value="">All Templates {templates.length}</option>
      {folders.map((f) => <option key={f.id} value={f.id}>{f.name} {templates.filter((t) => t.folderId === f.id).length}</option>)}
    </select>
  )
}
