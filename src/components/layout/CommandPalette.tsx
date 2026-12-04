import { useState } from 'react'
import { Command as CommandPrimitive } from 'cmdk'
import { Clock, CornerDownLeft, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { allNavItems } from '@/config/nav.config'
import { mockContactResults, mockLeads, type MockSearchResult } from '@/mocks/shell'
import { useUiStore } from '@/stores/ui.store'

const itemClass =
  'flex cursor-default items-center gap-3 rounded-lg px-3 py-2 text-xs text-ink outline-none data-[selected=true]:bg-brand/10'
const groupClass =
  '[&_[cmdk-group-heading]]:text-eyebrow [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2'

function KbdHint({ keys, label }: { keys: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <kbd className="rounded border border-line bg-paper px-1.5 py-0.5 font-sans text-[10px] text-muted">{keys}</kbd>
      {label}
    </span>
  )
}

function ResultGroup({ heading, results, onPick }: { heading: string; results: MockSearchResult[]; onPick: () => void }) {
  return (
    <CommandPrimitive.Group heading={heading} className={groupClass}>
      {results.map((r) => (
        <CommandPrimitive.Item key={r.id} value={`${r.label} ${r.detail ?? ''}`} onSelect={onPick} className={itemClass}>
          <Search className="size-4 text-muted" aria-hidden />
          <span className="flex-1 truncate">{r.label}</span>
          {r.detail && <span className="text-[11px] text-muted-2">{r.detail}</span>}
        </CommandPrimitive.Item>
      ))}
    </CommandPrimitive.Group>
  )
}

export function CommandPalette() {
  const open = useUiStore((s) => s.paletteOpen)
  const setOpen = useUiStore((s) => s.setPaletteOpen)
  const recent = useUiStore((s) => s.recentSearches)
  const removeRecent = useUiStore((s) => s.removeRecentSearch)
  const clearRecent = useUiStore((s) => s.clearRecentSearches)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  const close = () => setOpen(false)
  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) setQuery('')
  }
  const hasQuery = query.trim().length > 0

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[18%] max-w-[calc(100%-2rem)] -translate-y-0 gap-0 overflow-hidden rounded-xl border border-line bg-surface p-0 ring-0 sm:max-w-[510px]"
      >
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <CommandPrimitive loop label="Search" className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search className="size-4 shrink-0 text-muted" aria-hidden />
            <CommandPrimitive.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Jump to a lead, name, address, or phone…"
              className="h-12 w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted-2"
            />
          </div>

          <CommandPrimitive.List className="max-h-[340px] overflow-y-auto p-2">
            <CommandPrimitive.Empty className="py-8 text-center text-xs text-muted">No results</CommandPrimitive.Empty>

            {!hasQuery && recent.length > 0 && (
              <CommandPrimitive.Group className={groupClass}>
                <div className="flex items-center justify-between pr-3">
                  <span className="text-eyebrow px-3 py-2">Recent searches</span>
                  <button type="button" onClick={clearRecent} className="text-[11px] text-brand hover:underline">
                    Clear
                  </button>
                </div>
                {recent.map((text) => (
                  <CommandPrimitive.Item key={text} value={`recent ${text}`} onSelect={() => setQuery(text)} className={itemClass}>
                    <Clock className="size-4 text-muted" aria-hidden />
                    <span className="flex-1 truncate">{text}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${text}`}
                      tabIndex={-1}
                      onClick={(e) => {
                        e.stopPropagation()
                        removeRecent(text)
                      }}
                      className="rounded p-0.5 text-muted hover:bg-ink/10 hover:text-ink"
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </CommandPrimitive.Item>
                ))}
              </CommandPrimitive.Group>
            )}

            {hasQuery && (
              <>
                <ResultGroup heading="Leads" results={mockLeads} onPick={close} />
                <ResultGroup heading="Contacts" results={mockContactResults} onPick={close} />
                <CommandPrimitive.Group heading="Pages" className={groupClass}>
                  {allNavItems.map(({ id, label, to, icon: Icon }) => (
                    <CommandPrimitive.Item
                      key={id}
                      value={`page ${label}`}
                      onSelect={() => {
                        navigate(to)
                        handleOpenChange(false)
                      }}
                      className={itemClass}
                    >
                      <Icon className="size-4 text-muted" aria-hidden />
                      <span className="flex-1">{label}</span>
                      <span className="text-[11px] text-muted-2">{to}</span>
                    </CommandPrimitive.Item>
                  ))}
                </CommandPrimitive.Group>
              </>
            )}
          </CommandPrimitive.List>

          <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-[10.5px] text-muted">
            <KbdHint keys="↑↓" label="navigate" />
            <KbdHint keys="↵" label="open" />
            <KbdHint keys="esc" label="close" />
            <CornerDownLeft className="sr-only" />
          </div>
        </CommandPrimitive>
      </DialogContent>
    </Dialog>
  )
}
