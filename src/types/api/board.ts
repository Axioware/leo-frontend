/**
 * Kanban board payloads (LEO backend D2.0, /api/v1/companies/{company_id}/...). Field names are
 * exactly what the API sends. Sources in the backend:
 *   board list      apps/pipelines/serializers.py  BoardSerializer / StageSerializer
 *   board overview  apps/leads/board_serializers.py BoardViewSerializer (built by board.overview)
 *   column page     apps/leads/board_serializers.py ColumnPageSerializer (board.column_page)
 *   card            BoardCardSerializer = LeadCardSerializer (apps/leads/serializers.py) + version
 *   tags            apps/leads/serializers.py TagSerializer
 */

export type BoardKind = 'sales' | 'operations'

/** Backend Lead.temperature: '' means no temperature. */
export type ApiTemperature = 'hot' | 'warm' | 'cold' | ''

/** GET /boards/ stage entry (StageSerializer). */
export interface BoardListStage {
  id: string
  key: string
  name: string
  position: number
  color: string
  built_in: boolean
  is_protected: boolean
  /** Internal backend flag; LEO has no inactive state. Not used for display. */
  is_active: boolean
}

/**
 * GET /boards/ entry (BoardSerializer). A plain list (not paginated) of the boards the member may
 * see, ordered by kind ("operations" sorts before "sales"), then position, then name; stages in
 * position order.
 */
export interface BoardListItem {
  id: string
  key: string
  name: string
  kind: BoardKind
  position: number
  built_in: boolean
  /** Internal backend flag; LEO has no inactive state. Not used for display. */
  is_active: boolean
  stages: BoardListStage[]
}

/** {id, name} reference (channel, vendor, source). */
export interface ApiRef {
  id: string
  name: string
}

/** {id, key, name} reference (a card's board and stage). */
export interface ApiKeyedRef extends ApiRef {
  key: string
}

/** One held seat on a lead (SeatSerializer). Only the membership id: no member name is sent. */
export interface ApiSeat {
  role: string
  membership_id: string
  assigned_at: string
}

/** A tag on a card (TagRefSerializer). */
export interface ApiTagRef {
  id: string
  name: string
  color: string
}

/** One board card (BoardCardSerializer). Every timestamp is ISO 8601 with an offset. */
export interface BoardCard {
  id: string
  number: number
  /** The primary contact's display name; '' when there is none. */
  name: string
  /** The primary contact's first phone; '' when there is none. */
  phone: string
  /** The primary property's one-line address; '' when there is none. */
  address: string
  board: ApiKeyedRef
  /** On a hand-off card: its CURRENT Operations stage. */
  stage: ApiKeyedRef
  stage_entered_at: string
  temperature: ApiTemperature
  channel: ApiRef | null
  vendor: ApiRef | null
  source: ApiRef | null
  seats: ApiSeat[]
  tags: ApiTagRef[]
  /** A decimal string such as "185000.00", or null. Never a float. */
  asking_price: string | null
  archived_at: string | null
  created_at: string
  updated_at: string
  /** The lead's version: the expected_version of a future move (D2.2). */
  version: number
}

/** The board a view belongs to (BoardRefSerializer). */
export interface BoardRef {
  id: string
  key: string
  name: string
  kind: BoardKind
  position: number
}

/** A board tab (BoardTabSerializer). `count` never includes the hand-off. */
export interface BoardTab {
  id: string
  key: string
  name: string
  kind: BoardKind
  position: number
  count: number
}

/** A regular column (BoardColumnSerializer). `id` is the stage id; `count` is the whole column. */
export interface BoardColumn {
  id: string
  key: string
  name: string
  color: string
  position: number
  count: number
  cards: BoardCard[]
  next_cursor: string | null
}

/** The column endpoint's identifier for the hand-off column. */
export const HANDOFF_COLUMN = 'handoff'

/** The Sales "Under Contract" hand-off column (HandoffColumnSerializer). */
export interface HandoffColumn {
  id: typeof HANDOFF_COLUMN
  /** The Operations source board's name. */
  name: string
  source_board: BoardRef
  count: number
  cards: BoardCard[]
  next_cursor: string | null
}

export interface SortOption {
  key: string
  label: string
}

export interface BoardSort {
  active: string
  options: SortOption[]
}

/** D2.0 has no financial model: always {supported: false}, never totals. */
export interface BoardFinancials {
  supported: boolean
}

/** GET /boards/{board_id}/view/ */
export interface BoardView {
  board: BoardRef
  page_size: number
  sort: BoardSort
  /** This board's matching leads plus its hand-off count. */
  header_total: number
  tabs: BoardTab[]
  columns: BoardColumn[]
  handoff: HandoffColumn | null
  financials: BoardFinancials
}

/** GET /boards/{board_id}/columns/{stage_id|handoff}/cards/ */
export interface ColumnPage {
  board_id: string
  /** A stage id, or "handoff". */
  column: string
  count: number
  cards: BoardCard[]
  next_cursor: string | null
}

/** GET /tags/ entry (TagSerializer). */
export interface ApiTag {
  id: string
  name: string
  color: string
  usage_count: number
  created_at: string
  updated_at: string
}
