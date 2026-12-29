import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpDown, Phone } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ApiBoardFilters, type TagOptions } from '@/components/crm/ApiBoardFilters'
import { ApiKanbanBoard, type ApiBoardMoves } from '@/components/crm/ApiKanbanBoard'
import { pillTrigger } from '@/components/crm/BoardControls'
import { BoardPageSkeleton } from '@/components/crm/BoardSkeleton'
import { PageBand } from '@/components/page/PageBand'
import { PageContainer } from '@/components/page/PageContainer'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { adaptBoardCards, supportedCardFields, type BoardCardModel } from '@/lib/board-adapter'
import {
  applyMoveOverlay, confirmMove, dropDecision, markUnresolved, moveOutcomeMessage, rollbackMove, runMove, settleOverlay, startMove,
  type MoveAttempt, type MoveEffects, type MoveOverlay,
} from '@/lib/board-moves'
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
import { moveReconciler, overlayOf, useBoardMovesStore } from '@/stores/boardMoves.store'
import { useBoardPrefs } from '@/stores/boardPrefs.store'
import { useUiStore } from '@/stores/ui.store'
import type { BoardKind, BoardListItem } from '@/types/api/board'

interface ApiBoardPageProps { kind: BoardKind; title: string }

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
 * board views are fetched again afterwards (see lib/board-moves.ts). Not offered: reordering,
 * moves to another board, column editing, tab dragging, saved filters, Channel / Vendor,
 * table view, New Lead and financial totals. Search, Temp, Date lead created and
 * Tags go to the server (D2.1d); like the demo board, they live in this page's state, so they stay
 * while switching tabs and start empty on another page. Each column, and the hand-off, pages on its
 * own with Load more.
 */
export function ApiBoardPage({ kind, title }: ApiBoardPageProps) {
  const navigate = useNavigate()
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
  const [opened, setOpened] = useState<BoardCardModel | null>(null)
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
    mutationFn: async ({ attempt, targetName }: { attempt: MoveAttempt; targetName: string }) => {
      const update = (change: (o: MoveOverlay) => MoveOverlay) => useBoardMovesStore.getState().updateOverlay(attempt.companyId, change)
      const fx: MoveEffects = {
        post: apiClient.post,
        get: apiClient.get,
        confirmed: (version, stageId) => update((o) => confirmMove(o, attempt.leadId, version, Date.now(), stageId)),
        rolledBack: () => update((o) => rollbackMove(o, attempt.leadId)),
        unresolved: () => update((o) => markUnresolved(o, attempt.leadId, Date.now())),
        refreshViews: () => void queryClient.invalidateQueries({ queryKey: boardKeys.views(attempt.companyId) }),
        refreshBoards: () => void queryClient.invalidateQueries({ queryKey: boardKeys.list(attempt.companyId) }),
        sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      }
      const outcome = await runMove(attempt, fx)
      if (outcome.kind === 'refused' && outcome.failure.disableDragging && membershipId) useBoardMovesStore.getState().denyMoves(membershipId)
      useUiStore.getState().showToast(moveOutcomeMessage(outcome, targetName))
      if (outcome.kind === 'unresolved') {
        // Established outcomes are always reported; a still-unknown one when asked (Check again)
        // or when the automatic reads have run out.
        moveReconciler.track(attempt, fx, (later, { manual, exhausted }) => {
          if (later.kind !== 'unresolved' || manual || exhausted) useUiStore.getState().showToast(moveOutcomeMessage(later, targetName))
        })
      }
      return outcome
    },
  })
  const startCardMove = (card: Card, from: BoardColumnModel, to: BoardColumnModel) => {
    if (!model || !companyId || !generation || !canEdit || movesDenied) return
    const decision = dropDecision(from, to)
    if (!decision.ok) return
    let started = false
    useBoardMovesStore.getState().updateOverlay(companyId, (o) => {
      const next = startMove(o, { leadId: card.id, boardId: model.boardId, generation, fromColumnId: from.id, toColumnId: to.id, card })
      started = next !== null
      return next ?? o
    })
    if (!started) return // this lead is already moving (or its move is unresolved): nothing is sent
    moveMutation.mutate({
      attempt: { companyId, leadId: card.id, boardId: model.boardId, fromStageId: from.id, toStageId: decision.stageId, expectedVersion: card.version },
      targetName: to.name,
    })
  }
  const shown = model
    ? applyMoveOverlay(model.columns.map((c) => {
      const p = pagingOf(c, columnPaging[c.id])
      return { id: c.id, kind: c.kind, key: c.key, name: c.name, count: c.count, cards: columnCards(c, p), hasMore: p.cursor !== null }
    }), overlay, { boardId: model.boardId, generation })
    : null
  const checkAgain = (card: Card) => { if (companyId) void moveReconciler.checkNow(companyId, card.id) }
  const moves: ApiBoardMoves | undefined = canEdit && !movesDenied && shown
    ? { pending: shown.pending, unresolved: shown.unresolved, onMove: startCardMove, onCheckAgain: checkAgain }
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
          boardName={model.boardName} columns={model.columns} fields={fields} onOpen={setOpened} now={viewQuery.dataUpdatedAt}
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
      <Dialog open={!!opened} onOpenChange={(o) => !o && setOpened(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle>Lead detail isn't connected yet</DialogTitle>
          <DialogDescription>
            {opened ? `${opened.address ?? 'No address yet'}${opened.name ? ` · ${opened.name}` : ''} (lead #${opened.number}). ` : ''}
            Lead details will open here once they're connected to the server.
          </DialogDescription>
        </DialogContent>
      </Dialog>
    </PageContainer>
  )
}
