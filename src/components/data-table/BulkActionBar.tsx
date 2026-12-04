import type { ReactNode } from 'react'

export function BulkActionBar({ count, onClear, children }: { count: number; onClear: () => void; children: ReactNode }) {
  if (count === 0) return null
  return (
    <div role="region" aria-label="Bulk actions" className="sticky bottom-3 z-30 mx-auto flex w-fit max-w-full flex-wrap items-center gap-3 rounded-xl border border-brand/40 bg-surface px-4 py-2 text-xs shadow-xl">
      <span><b>{count}</b> selected</span>{children}<button type="button" onClick={onClear} className="text-muted hover:text-ink">Clear</button>
    </div>
  )
}
