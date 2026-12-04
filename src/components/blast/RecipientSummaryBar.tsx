export function RecipientSummaryBar({ selected, texts, emails, onAll, onNone }: { selected: number; texts: number; emails: number; onAll: () => void; onNone: () => void }) {
  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-xs" aria-live="polite">
      <span><b>{selected}</b> buyers selected · {texts} texts · {emails} emails</span>
      <span className="ml-auto flex gap-3"><button type="button" onClick={onAll} className="text-brand hover:underline">Select shown</button><button type="button" onClick={onNone} className="text-muted hover:text-ink">None</button></span>
    </div>
  )
}
