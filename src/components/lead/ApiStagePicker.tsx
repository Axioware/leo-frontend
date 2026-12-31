import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  blockReason, chooseBoard, enterTarget, initialNav, isSelectable, navForSearch, searchPicker, stageOf, stepBoard, stepStage,
  type PickerModel, type PickerNav, type PickerStage,
} from '@/lib/stage-picker'
import { cn } from '@/lib/utils'

interface ApiStagePickerProps {
  /** The lead's board and stage, as the lead detail has them (shown on the chip). */
  boardName: string
  stageName: string
  /** The picker's boards and stages (null while the board list loads or failed). */
  model: PickerModel | null
  /** The board list's state, for the popup's own loading / error message. */
  listStatus: 'pending' | 'error' | 'success'
  listError: string | null
  onRetryList: () => void
  /** False: the chip is shown but does not open (no permission, a move in progress, the lead refreshing). */
  enabled: boolean
  /** Why it is not enabled (the chip's title). */
  disabledReason: string | null
  busyLabel: string | null
  /** A selectable destination was chosen (click, or Enter on the highlighted column). */
  onChoose: (stage: PickerStage) => void
}

const badge = 'rounded px-1 py-px text-[9px] font-bold tracking-widest uppercase'

/**
 * D1a-2: the LEO stage picker of the API Lead Detail page (pure logic in lib/stage-picker.ts).
 * The chip under the lead name opens it beneath; the search box has focus and starts empty every
 * time. Focus never leaves the search box: ↑↓ and ←→ only move the highlight, and a move happens
 * only on Enter (with a selectable column highlighted) or a click on a selectable column. Escape
 * and a press outside close it without moving. Greyed columns (NOW, AI ONLY, the Pre-dispo hold)
 * cannot be chosen by any means.
 */
export function ApiStagePicker({ boardName, stageName, model, listStatus, listError, onRetryList, enabled, disabledReason, busyLabel, onChoose }: ApiStagePickerProps) {
  const ids = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [nav, setNav] = useState<PickerNav>({ boardId: null, highlightId: null })
  const search = useMemo(() => (model ? searchPicker(model, text) : null), [model, text])
  // The board list may arrive (or change) while the picker is open: a highlight it no longer has is dropped.
  const shownNav = model && nav.boardId === null ? initialNav(model) : nav
  const target = model ? enterTarget(model, shownNav) : null

  useEffect(() => {
    if (!open || !shownNav.highlightId) return
    listRef.current?.querySelector(`[data-stage-id="${CSS.escape(shownNav.highlightId)}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, shownNav.highlightId])

  const onOpenChange = (next: boolean) => {
    if (next && !enabled) return
    if (next) {
      setText('') // search is cleared every time the picker opens [LEO]
      setNav(model ? initialNav(model) : { boardId: null, highlightId: null })
    }
    setOpen(next)
  }
  const choose = (stage: PickerStage | null) => {
    if (!isSelectable(stage)) return
    setOpen(false)
    onChoose(stage)
  }
  const onText = (value: string) => {
    setText(value)
    if (model) setNav(navForSearch(model, searchPicker(model, value), shownNav))
  }
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!model) return
    const step = { ArrowDown: () => stepStage(model, shownNav, search, 1), ArrowUp: () => stepStage(model, shownNav, search, -1),
      ArrowRight: () => stepBoard(model, shownNav, search, 1), ArrowLeft: () => stepBoard(model, shownNav, search, -1) }[e.key]
    if (step) {
      e.preventDefault()
      setNav(step())
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (!e.nativeEvent.isComposing) choose(enterTarget(model, shownNav))
    }
  }

  const listboxId = `${ids}-columns`
  const optionId = (id: string) => `${ids}-stage-${id}`
  const shownBoard = model?.boards.find((b) => b.id === shownNav.boardId) ?? null

  const option = (stage: PickerStage) => {
    const highlighted = stage.id === shownNav.highlightId
    const reason = blockReason(stage)
    return (
      <div
        key={stage.id} id={optionId(stage.id)} role="option" aria-selected={highlighted} aria-disabled={stage.block !== null || undefined}
        data-stage-id={stage.id} data-block={stage.block ?? undefined} data-next={stage.next || undefined} title={reason ?? undefined}
        onClick={() => choose(stage)}
        className={cn(
          'flex items-center gap-2 rounded-md px-2 py-1.5 text-xs',
          stage.block === null ? 'cursor-pointer hover:bg-ink/5' : 'cursor-not-allowed text-muted opacity-60',
          highlighted && 'bg-brand/15 ring-1 ring-brand/40',
        )}
      >
        <span className="size-2 shrink-0 rounded-full bg-ink/30" style={stage.color ? { background: stage.color } : undefined} aria-hidden />
        <span className="min-w-0 flex-1 truncate">{stage.name}</span>
        {stage.block === 'current' && <span className={cn(badge, 'bg-ink/10')}>Now</span>}
        {stage.block === 'automation' && <span className={cn(badge, 'bg-ink/10')}>AI only</span>}
        {stage.next && <span className={cn(badge, 'bg-brand/20 text-brand')}>Next</span>}
        {stage.block === null && !stage.next && <ArrowRight className="size-3 text-muted" aria-hidden />}
        {reason && <span className="sr-only"> ({reason})</span>}
      </div>
    )
  }

  let body: React.ReactNode
  if (!model) {
    body = listStatus === 'error' ? (
      <div role="alert" className="space-y-2 p-3 text-xs">
        <p className="text-danger">The stages couldn't be loaded.{listError ? ` ${listError}` : ''}</p>
        <button type="button" onClick={onRetryList} className="h-8 rounded-lg border border-line px-3 hover:bg-ink/10">Try again</button>
      </div>
    ) : <p role="status" className="p-3 text-xs text-muted">Loading the stages…</p>
  } else {
    body = (
      <div className="grid min-h-0 grid-cols-[170px_1fr] gap-2">
        <ul aria-label="Boards" className="space-y-0.5 border-r border-line pr-2">
          {model.boards.map((b) => {
            const count = search ? search.counts[b.id] ?? 0 : null
            const active = !search && b.id === shownNav.boardId
            return (
              <li key={b.id}>
                <button
                  type="button" tabIndex={-1} data-testid="picker-board" data-board-id={b.id} aria-pressed={active}
                  onClick={() => { if (!search) setNav(chooseBoard(model, b.id)) }}
                  className={cn('flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink/5', active && 'bg-brand/10 font-medium', count === 0 && 'opacity-50')}
                >
                  <span className="min-w-0 flex-1 truncate">{b.name}</span>
                  {b.current && <span className={cn(badge, 'bg-brand/20 text-brand')}>Here</span>}
                  {count !== null && <span className="text-[10px] text-muted" data-testid="picker-board-count">{count}</span>}
                </button>
              </li>
            )
          })}
        </ul>
        <div ref={listRef} id={listboxId} role="listbox" aria-label={search ? 'Matching columns' : `${shownBoard?.name ?? ''} columns`} className="max-h-[min(380px,55vh)] overflow-y-auto">
          {search ? (
            search.groups.length === 0 ? <p className="p-2 text-xs text-muted" data-testid="picker-no-match">No column matches “{text.trim()}”.</p> : search.groups.map((g) => (
              <div key={g.board.id} role="group" aria-label={g.board.name} data-testid="picker-group" data-board-id={g.board.id} className="mb-2">
                <p className="text-eyebrow px-2 py-1">{g.board.name} <span className="text-muted">· {g.stages.length}</span></p>
                {g.stages.map(option)}
              </div>
            ))
          ) : (
            <>
              <p className="text-eyebrow px-2 py-1" data-testid="picker-board-heading">{shownBoard?.name}</p>
              {shownBoard?.stages.map(option)}
            </>
          )}
        </div>
      </div>
    )
  }

  const highlighted = model ? stageOf(model, shownNav.highlightId) : null
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger
        disabled={!enabled} data-testid="stage-chip" aria-label={`Stage: ${boardName}, ${stageName}. Change stage`} title={!enabled ? disabledReason ?? undefined : undefined}
        className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-left hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>
          <span className="block text-[9px] font-bold tracking-widest text-muted uppercase">{boardName}</span>
          <span className="block text-xs font-semibold">{busyLabel ?? stageName}</span>
        </span>
        <ChevronDown className="size-3.5 text-muted" aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" initialFocus={inputRef} className="w-[min(560px,94vw)] gap-2 border border-line bg-surface p-2" data-testid="stage-picker">
        <input
          ref={inputRef} type="text" value={text} onChange={(e) => onText(e.target.value)} onKeyDown={onKeyDown}
          placeholder="Search every column…" aria-label="Search every column" autoComplete="off" spellCheck={false}
          role="combobox" aria-expanded aria-controls={listboxId} aria-activedescendant={highlighted ? optionId(highlighted.id) : undefined}
          className="h-9 w-full rounded-lg border border-line bg-paper px-3 text-xs outline-none focus-visible:border-brand"
        />
        {body}
        <div className="flex flex-wrap gap-3 border-t border-line pt-2 text-[10px] text-muted" data-testid="picker-hints">
          <span>↑↓ column</span>
          <span>←→ board</span>
          <span data-testid="picker-enter-hint">{target ? `⏎ Move to ${target.name}` : '⏎ Move to …'}</span>
        </div>
      </PopoverContent>
    </Popover>
  )
}
