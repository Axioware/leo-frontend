import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpDown, Phone } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ApiBoardFilters, type TagOptions } from '@/components/crm/ApiBoardFilters'
import { ApiKanbanBoard, type ApiBoardMoves } from '@/components/crm/ApiKanbanBoard'
import { pillTrigger } from '@/components/crm/BoardControls'
import { BoardPageSkeleton } from '@/components/crm/BoardSkeleton'
import { GatedMoveDialog } from '@/components/crm/GatedMoveDialog'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'
import { adaptBoardCards, supportedCardFields, type BoardCardModel } from '@/lib/board-adapter'
import {
  applyMoveOverlay, confirmMove, dropDecision, markUnresolved, rollbackMove, settleOverlay, startMove,
  type MoveAttempt, type MoveFailure, type MoveOutcome, type MoveOverlay,
} from '@/lib/board-moves'
import { HANDOFF_GATE, dialogTitle, fallbackMayOpen, handoffEntryOf, opensDialog, type HandoffEntry } from '@/lib/move-forms'
import { executeMove } from '@/lib/move-runner'
import { useGatedMove } from '@/hooks/useGatedMove'
import {
  canLoadMore, columnCards, columnsFor, emptyBoardPaging, isCancelled, pageCancelled, pageErrorOf, pageFailed, pageLoaded, pageStarted, pagingGeneration, pagingOf,
  updateColumn, type BoardPagingState,
} from '@/lib/board-pagination'
import {
  SEARCH_DEBOUNCE_MS, checkSearch, chooseTags, chooseTemperatures, emptyApiFilters, hasApiFilters, resolveCreated, toBoardQuery, type ApiBoardFilters as Filters,
} from '@/lib/board-filters'
import { BoardQueryError, boardFilterKey } from '@/lib/board-query'
import { resolveRangeValue, type RangePreset, type RangeValue } from '@/lib/date-ranges'
import { boardKeys, boardNoun, boardsOfKind, buildBoardModel, classifyBoardFailure, demoBoardOf, selectBoard, shouldRetryBoardRead, type BoardColumnModel, type BoardModel } from '@/lib/board-view'
import type { BoardCardModel as Card } from '@/lib/board-adapter'
import { useCan } from '@/hooks/useCan'
import { cn } from '@/lib/utils'
import { apiClient } from '@/services/api/client'
import { fetchBoardView, fetchColumnPage, fetchHandoffPage, listBoards, listTags } from '@/services/api/boards'
import { useAuthStore } from '@/stores/auth.store'
import { isLeadMoving, leadMovesOf, moveReconciler, overlayOf, useBoardMovesStore } from '@/stores/boardMoves.store'
import { useBoardPrefs } from '@/stores/boardPrefs.store'
import { useUiStore } from '@/stores/ui.store'
import type { BoardKind, BoardListItem } from '@/types/api/board'
import type { MoveFormSubmission } from '@/types/api/lead'

interface ApiBoardPageProps { kind: BoardKind; title: string }

/**
 * D2.2c: a drop on a gated column, waiting for its form. Nothing is in the move overlay and nothing
 * was sent: the card, its version and the board snapshot are kept from the drop, so the move that
 * starts on submit is exactly the one the user dropped.
 */
interface GatedMove {
  card: BoardCardModel
  from: BoardColumnModel
  to: BoardColumnModel
  boardId: string
  generation: string
  gateKey: string
  /**
   * D2.2c-4: a drop on the hand-off column: the Operations stage the hand-off lands on (the source
   * board's first stage). The move is sent there; the board shows it in the hand-off column.
   */
  dest?: HandoffEntry
  /** This submission's id: generated when the dialog opens, replaced after a definite refusal, kept with an attempt whose outcome is unknown. */
  requestId: string
}

function Notice({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div role="status" className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-sm font-medium">{title}</p>
      {children && <p className="max-w-md text-xs text-muted">{children}</p>}
      {action}
    </div>
  )
}

function Tabs({ boards, model, activeId, onSelect }: { boards: BoardListItem[]; model: BoardModel | null; activeId: string | null; onSelect: (id: string) => void }) {
  // Tab order and names: the server's tabs when the overview is loaded, the board list until then.
  const tabs = model?.boardId === activeId && model ? model.tabs : boards.map((b) => ({ id: b.id, name: b.name, count: null as number | null, active: b.id === activeId }))
  return (
    <div role="tablist" aria-label="Pipelines" className="flex items-center gap-1.5 overflow-x-auto pl-2">
      {tabs.map((t) => (
        <button
          key={t.id} type="button" role="tab" aria-selected={t.active} onClick={() => onSelect(t.id)}
          className={cn('flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors', t.active ? 'border-brand/50 bg-gradient-to-b from-brand-strong/40 to-brand-strong/20 text-white' : 'border-transparent text-muted hover:text-ink')}
        >
          {t.name}{t.count !== null && <span className={cn('rounded-full px-1.5 text-[10px]', t.active ? 'bg-white/15' : 'bg-ink/10')}>{t.count.toLocaleString()}</span>}
        </button>
      ))}
    </div>
  )
}

/**
 * The Sales or Operations board in API mode (a backend is configured). Data comes only from the
 * D2.0 endpoints through the app's one session; a failed request shows an error, never demo data.
 * Stage moves (D2.2): a member with leads.edit drags a card to another stage column of the board;
 * the move is shown at once from an overlay kept apart from the server data, sent once, and the
 * board views are fetched again afterwards (see lib/board-moves.ts). D2.2c-4: on the Sales board, a
 * card dropped on the "Under Contract" hand-off column opens "Move to Under Contract"; once
 * submitted, the lead is moved to the Operations board's first stage (the hand-off). Not offered: reordering,
 * moves to another board, column editing, tab dragging, saved filters, Channel / Vendor,
 * table view, New Lead and financial totals. Search, Temp, Date lead created and
 * Tags go to the server (D2.1d); like the demo board, they live in this page's state, so they stay
 * while switching tabs and start empty on another page. Each column, and the hand-off, pages on its
 * own with Load more.
 */
export function ApiBoardPage({ kind, title }: ApiBoardPageProps) {
  const navigate = useNavigate()
  const location = useLocation()
  // D1a-1: a card opens the API-backed lead page; "Back" there returns to this board's URL (path and
  // query string, e.g. ?board=). Search, filters and Load more pages are this page's state, not URL
  // parameters, so they are not restored.
  const openLead = (card: BoardCardModel) => navigate(`/leads/${encodeURIComponent(card.id)}`, { state: { from: `${location.pathname}${location.search}` } })
  const [params, setParams] = useSearchParams()
  const companyId = useAuthStore((s) => s.context?.company.id ?? null)
  const membershipId = useAuthStore((s) => s.context?.membership.id ?? null)
  const queryClient = useQueryClient()
  // Moves are offered to members with leads.edit (display only: the server enforces it) unless the
  // server already refused one with 403 in this session.
  const canEdit = useCan('leads.edit')
  const movesDenied = useBoardMovesStore((s) => (membershipId ? s.deniedMemberships[membershipId] === true : false))
  const demoBoard = demoBoardOf(kind)
  const cardFields = useBoardPrefs((s) => s.boards[demoBoard].cardFields)
  const handoffFolded = useBoardPrefs((s) => s.boards[demoBoard].ucFolded)
  const setPrefs = useBoardPrefs((s) => s.setPrefs)
  const requestedId = params.get('board')
  const fields = supportedCardFields(cardFields)
  // The filters in force. The overview, every page request, the cache key and the paging snapshot
  // all use the one `query` made from them, so they can never disagree.
  const [filters, setFilters] = useState<Filters>(emptyApiFilters)
  const query = useMemo(() => toBoardQuery(filters), [filters])
  const filtered = hasApiFilters(filters)
  // The search box: what is typed, applied after a pause if the backend would accept it.
  const [searchText, setSearchText] = useState('')
  const searchCheck = checkSearch(searchText)
  const pendingSearch = searchCheck.ok ? searchCheck.text : null
  const [filterError, setFilterError] = useState<string | null>(null)
  useEffect(() => {
    if (pendingSearch === null || pendingSearch === filters.search) return
    const timer = setTimeout(() => setFilters((f) => ({ ...f, search: pendingSearch })), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [pendingSearch, filters.search])
  const [paging, setPaging] = useState<BoardPagingState>(emptyBoardPaging)
  // In-flight page requests by `${generation}|${columnId}`: one per column at a time.
  const inFlight = useRef(new Map<string, AbortController>())

  const boardsQuery = useQuery({
    queryKey: boardKeys.list(companyId ?? ''),
    queryFn: ({ signal }) => listBoards(apiClient.get, companyId as string, signal),
    enabled: companyId !== null,
    retry: shouldRetryBoardRead,
  })
  const tagsQuery = useQuery({
    queryKey: boardKeys.tags(companyId ?? ''),
    queryFn: ({ signal }) => listTags(apiClient.get, companyId as string, signal),
    enabled: companyId !== null,
    retry: shouldRetryBoardRead,
  })
  const tagFailure = tagsQuery.isError ? classifyBoardFailure(tagsQuery.error) : null
  const tagOptions: TagOptions = {
    status: tagsQuery.status,
    tags: tagsQuery.data ?? [],
    error: tagFailure?.kind === 'error' ? tagFailure.message : null,
    retry: () => void tagsQuery.refetch(),
  }

  // A choice the backend would refuse is reported and not applied (the filters in force stay).
  const applyFilter = (change: (f: Filters) => Filters) => {
    try {
      const next = change(filters)
      setFilterError(null)
      setFilters(next)
    } catch (error) {
      if (!(error instanceof BoardQueryError)) throw error
      setFilterError(error.message)
    }
  }
  const onTemperatures = (values: string[]) => applyFilter((f) => ({ ...f, temperatures: chooseTemperatures(values) }))
  const onTags = (values: string[]) => applyFilter((f) => ({ ...f, tags: chooseTags(values) }))
  const onCreated = (value: RangeValue | null) => applyFilter((f) => ({
    ...f,
    // Resolved now, against the real time: relative presets ("Today", "Last 30 days") are fixed
    // when chosen, so the query does not drift while the board is open.
    created: value ? resolveCreated(value, (v, now) => resolveRangeValue({ ...v, preset: v.preset as RangePreset }, now), new Date()) : null,
  }))
  const clearSearch = () => { setSearchText(''); setFilters((f) => ({ ...f, search: '' })) }
  const clearAll = () => { setSearchText(''); setFilterError(null); setFilters(emptyApiFilters()) }

  const selection = boardsQuery.data ? selectBoard(boardsQuery.data, kind, requestedId) : null
  const board = selection?.kind === 'board' ? selection.board : null

  const viewQuery = useQuery({
    queryKey: boardKeys.view(companyId ?? '', board?.id ?? '', query),
    queryFn: ({ signal }) => fetchBoardView(apiClient.get, companyId as string, (board as BoardListItem).id, query, signal),
    enabled: companyId !== null && board !== null,
    retry: shouldRetryBoardRead,
    // Every change of board or filters asks the server again, even for a query seen a moment ago:
    // a cached overview may be shown while it loads, but the fresh one replaces it.
    staleTime: 0,
    select: buildBoardModel,
  })
  // Only the selected board's own overview is drawn: never another board's while it loads.
  const model = board && viewQuery.data?.boardId === board.id ? viewQuery.data : null

  // Load more. Paging state belongs to one snapshot (company, board, filters, overview fetch).
  // Changing the board or the filters, even back to an earlier query, starts every column over
  // from its overview (React's adjust-state-while-rendering), and an answer for an older snapshot
  // is dropped.
  const pagingScope = `${companyId ?? ''}|${board?.id ?? ''}|${boardFilterKey(query)}`
  const [scope, setScope] = useState(pagingScope)
  if (scope !== pagingScope) {
    setScope(pagingScope)
    setPaging(emptyBoardPaging)
  }
  const generation = model && companyId ? pagingGeneration(companyId, model.boardId, boardFilterKey(query), viewQuery.dataUpdatedAt) : ''
  const columnPaging = columnsFor(paging, generation)
  useEffect(() => {
    const requests = inFlight.current
    // Leaving this snapshot (board switch, new filters, reload, unmount): cancel its requests.
    return () => { for (const [key, controller] of requests) if (key.startsWith(`${generation}|`)) controller.abort() }
  }, [generation])

  const loadMore = (column: BoardColumnModel) => {
    if (!model || !companyId || !generation) return
    const gen = generation
    const key = `${gen}|${column.id}`
    const current = pagingOf(column, columnPaging[column.id])
    if (!canLoadMore(current) || inFlight.current.has(key)) return // one page at a time per column
    const controller = new AbortController()
    inFlight.current.set(key, controller)
    setPaging((s) => updateColumn(s, gen, column.id, column, pageStarted, true))
    const boardId = model.boardId
    const cursor = current.cursor
    const request = async () => column.kind === 'handoff'
      ? fetchHandoffPage(apiClient.get, companyId, boardId, query, cursor, controller.signal)
      : fetchColumnPage(apiClient.get, companyId, boardId, column.id, query, cursor, controller.signal)
    request()
      .then((page) => {
        const cards = adaptBoardCards(page.cards)
        setPaging((s) => updateColumn(s, gen, column.id, column, (p) => pageLoaded(column, p, cards, page.next_cursor)))
      })
      .catch((error: unknown) => {
        setPaging((s) => updateColumn(s, gen, column.id, column, (p) => (isCancelled(error) ? pageCancelled(p) : pageFailed(p, pageErrorOf(error)))))
      })
      .finally(() => { if (inFlight.current.get(key) === controller) inFlight.current.delete(key) })
  }

  // Stage moves in progress (D2.2). The overlay lives next to the server data, never inside the
  // query cache, in a module store (stores/boardMoves.store.ts) keyed by company: it outlives this
  // page, so a move still in flight when the page unmounts is still shown and locked when a board
  // page mounts again. Store updates are synchronous: the drop handler checks getState(), so a
  // second drop of a moving card can never send a second request, even before React re-renders.
  const overlay = useBoardMovesStore((s) => overlayOf(s, companyId))
  // A fresh overview of this board settles the moves it already includes: from then on the server's
  // columns, counts and cursors show them, and those leads can be moved again.
  const settledBoard = model?.boardId ?? null
  const overviewAt = viewQuery.dataUpdatedAt
  useEffect(() => {
    if (settledBoard && companyId) useBoardMovesStore.getState().updateOverlay(companyId, (o) => settleOverlay(o, settledBoard, overviewAt))
  }, [companyId, settledBoard, overviewAt])

  // The whole move runs inside the mutation function: answer, overlay, refresh and message happen
  // even if this page is no longer on screen; an unresolved outcome is handed to the tab's move
  // reconciler, which keeps reading the lead (never the POST) until it is established. The POST is
  // never aborted and never sent twice; refreshing invalidates every board view of the company, and
  // the query client coalesces the refreshes of several moves. networkMode 'always': an offline
  // browser fails the POST at once (then reconciled as an unknown outcome) instead of pausing the
  // mutation and sending it later on reconnect.
  const moveMutation = useMutation({
    networkMode: 'always',
    mutationFn: async ({ attempt, targetName, onRefused, overlayColumn }: {
      attempt: MoveAttempt
      targetName: string
      /** Handles a refusal itself (the gated-move dialog); true: no toast. */
      onRefused?: (failure: MoveFailure) => boolean
      /** The column of this board that shows the lead at a confirmed stage (a hand-off: the hand-off column). Default: the stage itself. */
      overlayColumn?: (stageId: string) => string
    }) => {
      const update = (change: (o: MoveOverlay) => MoveOverlay) => useBoardMovesStore.getState().updateOverlay(attempt.companyId, change)
      // The shared move (lib/move-runner.ts); this board's lock is the overlay entry.
      return executeMove({
        attempt, targetName, onRefused, queryClient, membershipId,
        lock: {
          confirmed: (version, stageId) => update((o) => confirmMove(o, attempt.leadId, version, Date.now(), overlayColumn ? overlayColumn(stageId) : stageId)),
          rolledBack: () => update((o) => rollbackMove(o, attempt.leadId)),
          unresolved: () => update((o) => markUnresolved(o, attempt.leadId, Date.now())),
        },
      })
    },
  })

  // D2.2c gated moves (Cancelled): the form is collected BEFORE the move starts. One dialog at a
  // time (hooks/useGatedMove.ts, shared with the Lead Detail page).
  const gatedMove = useGatedMove<GatedMove>()
  const gated = gatedMove.gated
  const gatedRef = gatedMove.ref
  const openGated = (card: Card, from: BoardColumnModel, to: BoardColumnModel, gateKey: string, boardId: string, gen: string, dest?: HandoffEntry) =>
    gatedMove.open({ card, from, to, boardId, generation: gen, gateKey, ...(dest ? { dest } : {}) })
  const closeGated = gatedMove.close

  /** Records the move in the overlay and sends it once; null when the lead is already moving (nothing is sent). */
  const beginMove = (
    m: { card: Card; from: BoardColumnModel; to: BoardColumnModel; boardId: string; generation: string; dest?: HandoffEntry },
    extra: { form?: MoveFormSubmission; requestId?: string; onRefused?: (failure: MoveFailure) => boolean } = {},
  ): Promise<MoveOutcome> | null => {
    if (!companyId) return null
    // A lead moving from its Lead Detail page (D1a-2) is locked here too: nothing is sent.
    if (Object.hasOwn(leadMovesOf(useBoardMovesStore.getState(), companyId), m.card.id)) return null
    let started = false
    useBoardMovesStore.getState().updateOverlay(companyId, (o) => {
      const next = startMove(o, { leadId: m.card.id, boardId: m.boardId, generation: m.generation, fromColumnId: m.from.id, toColumnId: m.to.id, card: m.card })
      started = next !== null
      return next ?? o
    })
    if (!started) return null // this lead is already moving (or its move is unresolved): nothing is sent
    // A hand-off is sent to its Operations stage; while it is shown on this board, any stage of the
    // Operations source board is the hand-off column.
    const dest = m.dest
    const sourceStages = dest ? new Set((boardsQuery.data?.find((b) => b.id === dest.boardId)?.stages ?? []).map((st) => st.id).concat(dest.stageId)) : null
    return moveMutation.mutateAsync({
      attempt: {
        companyId, leadId: m.card.id, boardId: dest?.boardId ?? m.boardId, fromStageId: m.from.id, toStageId: dest?.stageId ?? m.to.id, expectedVersion: m.card.version,
        ...(extra.form ? { form: extra.form, requestId: extra.requestId } : {}),
      },
      targetName: m.to.name,
      onRefused: extra.onRefused,
      ...(sourceStages ? { overlayColumn: (stageId: string) => (sourceStages.has(stageId) ? m.to.id : stageId) } : {}),
    })
  }

  const startCardMove = (card: Card, from: BoardColumnModel, to: BoardColumnModel) => {
    if (!model || !companyId || !generation || !canEdit || movesDenied) return
    const decision = dropDecision(from, to)
    if (!decision.ok) return
    const m = { card, from, to, boardId: model.boardId, generation }
    if (to.kind === 'handoff') {
      // D2.2c-4: the hand-off. dropDecision accepted it only because the column accepts hand-offs
      // (the server's Under Contract entry gate, from this Sales board). The form comes first; the
      // move goes to the Operations board's first stage. Opened on the next tick (see below).
      const dest = handoffEntryOf(boardsQuery.data, to.sourceBoardId)
      if (!dest) {
        useUiStore.getState().showToast(`The ${to.name} board's stages couldn't be read, so lead #${card.number} wasn't handed off. Try again.`)
        void boardsQuery.refetch()
        return
      }
      window.setTimeout(() => {
        if (fallbackMayOpen(gatedRef.current) && !isLeadMoving(useBoardMovesStore.getState(), companyId, card.id)) openGated(card, from, to, HANDOFF_GATE, m.boardId, m.generation, dest)
      }, 0)
      return
    }
    if (opensDialog(to.moveGate)) {
      // A gated column: ask for the form first. Nothing is shown as moved and nothing is sent yet.
      // Opened on the next tick: a pointer drop ends inside the drag's own pointer events, which the
      // dialog would otherwise take for a press outside it (and close on the next press).
      const gateKey = (to.moveGate as { key: string }).key
      window.setTimeout(() => {
        // Never over an open dialog (the modal dialog blocks the board, so this is only a guard).
        if (fallbackMayOpen(gatedRef.current) && !isLeadMoving(useBoardMovesStore.getState(), companyId, card.id)) openGated(card, from, to, gateKey, m.boardId, m.generation)
      }, 0)
      return
    }
    // A plain move. Should the server ask for a form the board had no hint of (move_form_required
    // for a gate the board offers a dialog for), the dialog opens instead of a message.
    const onRefused = (failure: MoveFailure) => {
      const gate = failure.kind === 'formRequired' ? failure.gate : undefined
      if (!gate || !opensDialog({ key: gate.key, supported: gate.supported === true })) return false
      if (!fallbackMayOpen(gatedRef.current)) {
        // Another lead's form is open: it is never replaced. This move stays refused (rolled back).
        useUiStore.getState().showToast(`Lead #${card.number} needs a form to move to ${to.name}, so it was not moved. Finish the open form, then move it again.`)
        return true
      }
      openGated(card, from, to, gate.key, m.boardId, m.generation)
      return true
    }
    beginMove(m, { onRefused })?.catch(() => undefined)
  }

  const submitGated = (form: MoveFormSubmission) =>
    gatedMove.submit(form, (g, f, onRefused) => beginMove(g, { form: f, requestId: g.requestId, onRefused }))
  const shown = model
    ? applyMoveOverlay(model.columns.map((c) => {
      const p = pagingOf(c, columnPaging[c.id])
      return { id: c.id, kind: c.kind, key: c.key, name: c.name, count: c.count, cards: columnCards(c, p), hasMore: p.cursor !== null }
    }), overlay, { boardId: model.boardId, generation })
    : null
  // Leads moving from their Lead Detail page (D1a-2) are shown busy where the server data has them
  // (never drawn anywhere else) and cannot be dragged; an unresolved one offers Check again.
  const leadMoves = useBoardMovesStore((s) => leadMovesOf(s, companyId))
  const busy = useMemo(() => {
    if (!shown) return null
    const ids = Object.keys(leadMoves)
    if (ids.length === 0) return { pending: shown.pending, unresolved: shown.unresolved }
    return {
      pending: new Set([...shown.pending, ...ids]),
      unresolved: new Set([...shown.unresolved, ...ids.filter((id) => leadMoves[id].status === 'unresolved')]),
    }
  }, [shown, leadMoves])
  const checkAgain = (card: Card) => { if (companyId) void moveReconciler.checkNow(companyId, card.id) }
  const moves: ApiBoardMoves | undefined = canEdit && !movesDenied && busy
    ? { pending: busy.pending, unresolved: busy.unresolved, onMove: startCardMove, onCheckAgain: checkAgain }
    : undefined

  const openBoard = (id: string) => setParams((p) => { p.set('board', id); return p })
  const own = boardsQuery.data ? boardsOfKind(boardsQuery.data, kind) : []
  const noun = (n: number) => boardNoun(kind, n)

  let body: React.ReactNode
  if (companyId === null || boardsQuery.isPending) body = <BoardPageSkeleton />
  else if (boardsQuery.isError) {
    const failure = classifyBoardFailure(boardsQuery.error)
    body = <Notice title="The boards couldn't be loaded." action={<button type="button" className={pillTrigger} onClick={() => void boardsQuery.refetch()}>Try again</button>}>{failure.kind === 'error' ? failure.message : null}</Notice>
  } else if (selection?.kind === 'noAccess') {
    body = <Notice title={`You don't have access to the ${title} boards.`}>Ask an admin if you need it.</Notice>
  } else if (selection?.kind === 'unavailable') {
    body = (
      <Notice title="This board isn't available." action={<button type="button" className={pillTrigger} onClick={() => openBoard(selection.fallback.id)}>Open {selection.fallback.name}</button>}>
        It may have been removed, or you may not have access to it.
      </Notice>
    )
  } else if (viewQuery.isError) {
    const failure = classifyBoardFailure(viewQuery.error)
    if (failure.kind === 'unavailable') {
      const fallback = own.find((b) => b.id !== board?.id)
      body = <Notice title="This board isn't available." action={fallback && <button type="button" className={pillTrigger} onClick={() => openBoard(fallback.id)}>Open {fallback.name}</button>}>It may have been removed, or you may not have access to it.</Notice>
    } else if (failure.kind === 'noAccess') {
      body = <Notice title="You don't have access to this board.">Ask an admin if you need it.</Notice>
    } else {
      body = <Notice title="The board couldn't be loaded." action={<button type="button" className={pillTrigger} onClick={() => void viewQuery.refetch()}>Try again</button>}>{failure.message}</Notice>
    }
  } else if (!model) body = <BoardPageSkeleton />
  else {
    body = (
      <>
        {model.isEmpty && (filtered ? (
          <p role="status" className="flex items-center gap-3 px-6 pb-2 text-xs text-muted">
            No {noun(0)} match these filters.<button type="button" onClick={clearAll} className="text-brand">Clear filters</button>
          </p>
        ) : <p role="status" className="px-6 pb-2 text-xs text-muted">No {noun(0)} on this board yet.</p>)}
        <ApiKanbanBoard
          boardName={model.boardName} columns={model.columns} fields={fields} onOpen={openLead} now={viewQuery.dataUpdatedAt}
          paging={columnPaging} shown={shown?.columns} moves={moves} onLoadMore={loadMore} onReloadBoard={() => void viewQuery.refetch()}
          handoffFolded={handoffFolded} onToggleHandoff={() => setPrefs(demoBoard, { ucFolded: !handoffFolded })}
        />
      </>
    )
  }

  const sortLabel = model?.sortLabel ?? 'Newest first' // D2.0 has one sort; choosing sorts is D2.3
  return (
    <PageContainer>
      <PageBand compact title={title} subtitle={model ? `${model.headerTotal.toLocaleString()} ${noun(model.headerTotal)}` : undefined}
        tabs={own.length > 0 ? <Tabs boards={own} model={model} activeId={board?.id ?? null} onSelect={openBoard} /> : undefined}
        actions={kind === 'sales' ? (
          <button type="button" aria-label="Dial this board" onClick={() => navigate('/dialer')} className="flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:bg-ink/10 hover:text-ink"><Phone className="size-4" aria-hidden /></button>
        ) : undefined} />
      <div className="flex h-[calc(100vh-52px-53px)] min-h-[480px] flex-col">
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6 [&>*]:shrink-0">
          <ApiBoardFilters
            searchText={searchText} searchError={searchCheck.ok ? null : searchCheck.message}
            onSearchText={setSearchText} onClearSearch={clearSearch}
            temperatures={filters.temperatures} onTemperatures={onTemperatures}
            created={(filters.created?.value as RangeValue | undefined) ?? null} onCreated={onCreated}
            tags={filters.tags} onTags={onTags} tagOptions={tagOptions}
            filterError={filterError} canClearAll={filtered || searchText !== ''} onClearAll={clearAll}
          />
          <div className="ml-auto flex items-center gap-2">
            <span className={cn(pillTrigger, 'pointer-events-none')} aria-label={`Sort: ${sortLabel}`}><ArrowUpDown className="size-3.5 text-muted" aria-hidden />{sortLabel}</span>
          </div>
        </div>
        <div className="min-h-0 flex-1 pt-1">{body}</div>
      </div>
      {gated && companyId && (
        <GatedMoveDialog
          key={`${gated.card.id}|${gated.to.id}`} companyId={companyId} gateKey={gated.gateKey} title={dialogTitle(gated.gateKey, gated.to.name)}
          leadNumber={gated.card.number} targetName={gated.to.name} targetKey={gated.to.key ?? undefined} onCancel={closeGated} onSubmit={submitGated}
        />
      )}
    </PageContainer>
  )
}
