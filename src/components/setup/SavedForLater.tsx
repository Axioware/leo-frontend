import { Card } from '@/components/ui-shared/Card'
import { useSetupStore } from '@/stores/setup.store'

export function SavedForLater({ onResume }: { onResume: (id: string) => void }) {
  const steps = useSetupStore((s) => s.steps).filter((s) => s.saved && !s.done)
  if (steps.length === 0) return null
  return (
    <section aria-label="Saved for later" className="space-y-2"><h2 className="text-sm font-semibold">Saved for later</h2>
      <Card className="divide-y divide-line p-0">{steps.map((s) => <div key={s.id} className="flex items-center gap-3 px-4 py-2.5 text-xs"><span className="min-w-0 flex-1"><b>{s.title}</b><span className="block text-muted">{s.description}</span></span><button type="button" onClick={() => onResume(s.id)} className="text-brand hover:underline">Resume</button></div>)}</Card></section>
  )
}
