import { Search } from 'lucide-react'
import { isMac } from '@/lib/platform'
import { useUiStore } from '@/stores/ui.store'

export function GlobalSearchButton() {
  const open = useUiStore((s) => s.setPaletteOpen)
  return (
    <button
      type="button"
      onClick={() => open(true)}
      aria-label="Search leads, people, places"
      aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
      className="flex h-9 w-9 flex-none items-center justify-center gap-2 rounded-lg border border-line bg-surface text-muted-2 transition-colors hover:bg-ink/10 sm:w-auto sm:max-w-[480px] sm:flex-1 sm:justify-start sm:px-3"
    >
      <Search className="size-4 shrink-0 text-muted" aria-hidden />
      <span className="hidden flex-1 truncate text-left text-[10.5px] sm:inline">Search leads, people, places…</span>
      <kbd className="hidden rounded border border-line bg-paper px-1.5 py-0.5 font-sans text-[10px] text-muted sm:inline">
        {isMac ? '⌘K' : 'Ctrl K'}
      </kbd>
    </button>
  )
}
