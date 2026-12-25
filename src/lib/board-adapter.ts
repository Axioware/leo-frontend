/**
 * D2.1a: a backend board card (D2.0 BoardCard) as the view model the board UI renders in API mode.
 *
 * Only what D2.0 actually sends is mapped. Nothing is filled in to look like the mock `Lead`
 * type: there are no tasks, calls, texts, last touch, Open flag, after-hours, bot, deal type,
 * listing tags, contract price, offers, fees or other money besides the asking price, and no
 * member names (seats carry membership ids only). The card fields the UI may switch on in API
 * mode are listed in API_CARD_FIELDS; every other field stays hidden rather than rendered empty.
 *
 * Pure. Relative imports only: this module is also loaded by the Node test runner.
 */
import type { ApiTemperature, BoardCard } from '../types/api/board.ts'

/** The frontend's temperature representation (types/crm.ts Temperature): null = none. */
export type CardTemperature = 'hot' | 'warm' | 'cold' | null

export interface CardRef {
  id: string
  name: string
}

export interface CardKeyedRef extends CardRef {
  key: string
}

/** A held seat: the role and the membership id only (no name is resolved here). */
export interface CardSeat {
  role: string
  membershipId: string
  assignedAt: number
}

export interface CardTag {
  id: string
  name: string
  color: string
}

/** One board card in API mode. */
export interface BoardCardModel {
  /** The backend lead id (UUID). */
  id: string
  /** The lead's version: the expected_version of a future move (D2.2). */
  version: number
  /** The company-unique lead number. */
  number: number
  /** Primary contact's display name; '' when there is none. */
  name: string
  /** Primary contact's first phone; '' when there is none. */
  phone: string
  /** Primary property's one-line address; null when there is none (the card shows "No address yet"). */
  address: string | null
  temperature: CardTemperature
  /** The card's board. On a hand-off card: the Operations board. */
  board: CardKeyedRef
  /** The card's stage. On a hand-off card: its current Operations stage (shown on the card). */
  stage: CardKeyedRef
  tags: CardTag[]
  /** "Came from". */
  source: CardRef | null
  vendor: CardRef | null
  channel: CardRef | null
  /** The asking price exactly as the API sent it ("185000.00"), never converted to a float. */
  askingPrice: string | null
  seats: CardSeat[]
  /** Milliseconds since the epoch. */
  createdAt: number
  stageEnteredAt: number
  updatedAt: number
}

/**
 * The card fields (boardPrefs card-field ids) that D2.0 can fill. Everything else in
 * defaultCardFields is unsupported in API mode and must stay hidden:
 *   sellerName name · phone phone · temperature temperature · moneyLine asking price only ·
 *   created created_at · cameFrom source · vendor vendor · timeInColumn stage_entered_at ·
 *   tags tags.
 * `people` (seat avatars) is deliberately absent: member names are not resolved yet (Q7).
 */
export const API_CARD_FIELDS = ['sellerName', 'phone', 'temperature', 'moneyLine', 'created', 'cameFrom', 'vendor', 'timeInColumn', 'tags'] as const
export type ApiCardField = (typeof API_CARD_FIELDS)[number]

/** The user's card-field choice limited to what API mode supports, in the user's order. */
export function supportedCardFields(fields: readonly string[]): ApiCardField[] {
  return fields.filter((f): f is ApiCardField => (API_CARD_FIELDS as readonly string[]).includes(f))
}

const TEMPERATURES: Record<ApiTemperature, CardTemperature> = { hot: 'hot', warm: 'warm', cold: 'cold', '': null }

/** '' (no temperature) and anything unknown become null. */
export function adaptTemperature(value: string | null | undefined): CardTemperature {
  return value != null && Object.hasOwn(TEMPERATURES, value) ? TEMPERATURES[value as ApiTemperature] : null
}

function time(value: string, field: string): number {
  const ms = Date.parse(value)
  if (Number.isNaN(ms)) throw new Error(`Board card has an invalid ${field}.`)
  return ms
}

const ref = (r: { id: string; name: string } | null): CardRef | null => (r ? { id: r.id, name: r.name } : null)

export function adaptBoardCard(card: BoardCard): BoardCardModel {
  return {
    id: card.id,
    version: card.version,
    number: card.number,
    name: card.name,
    phone: card.phone,
    address: card.address === '' ? null : card.address,
    temperature: adaptTemperature(card.temperature),
    board: { id: card.board.id, key: card.board.key, name: card.board.name },
    stage: { id: card.stage.id, key: card.stage.key, name: card.stage.name },
    tags: card.tags.map((t) => ({ id: t.id, name: t.name, color: t.color })),
    source: ref(card.source),
    vendor: ref(card.vendor),
    channel: ref(card.channel),
    askingPrice: card.asking_price,
    seats: card.seats.map((s) => ({ role: s.role, membershipId: s.membership_id, assignedAt: time(s.assigned_at, 'seat assigned_at') })),
    createdAt: time(card.created_at, 'created_at'),
    stageEnteredAt: time(card.stage_entered_at, 'stage_entered_at'),
    updatedAt: time(card.updated_at, 'updated_at'),
  }
}

export const adaptBoardCards = (cards: BoardCard[]): BoardCardModel[] => cards.map(adaptBoardCard)
