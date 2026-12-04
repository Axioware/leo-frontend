import { FileText } from 'lucide-react'

export function SopEmptyState({ connected }: { connected: boolean }) {
  return (
    <div className="m-auto flex flex-col items-center gap-2 p-8 text-center"><FileText className="size-9 text-muted-2" aria-hidden />
      <p className="text-sm font-semibold">Pick a document</p>
      <p className="max-w-xs text-xs text-muted">{connected ? 'Choose a document from the list.' : 'Connect your SOP folder and choose a document to get started.'}</p></div>
  )
}
