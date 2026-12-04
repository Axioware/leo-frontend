import { workspaceSettings } from '@/mocks/crm/settings'
import type { Expense } from '@/types/crm'

type N = number | null | undefined
const has = (n: N): n is number => n != null && Number.isFinite(n)

/** VERIFIED against the reference: 539,674 − 425,000 = 114,674. A deal above its MAO is negative here; the Leaderboard counts it as $0. */
export const underMao = (cashMao: N, contractPrice: N): number | null => (has(cashMao) && has(contractPrice) ? cashMao - contractPrice : null)

/** VERIFIED: 539,674 × 0.95 ≈ 512,690. The percentage is the workspace "Offer Calculator" setting. */
export const openAt = (cashMao: N, pct: number = workspaceSettings.openPct): number | null => (has(cashMao) ? Math.round(cashMao * pct) : null)

/** Retrades are listed but NOT subtracted unless they change the price — UNVERIFIED. */
export const totalCosts = (expenses: Pick<Expense, 'amount'>[]): number => expenses.reduce((s, e) => s + e.amount, 0)

/** Stated by the reference: "The projected fee, less the costs logged". */
export const projProfit = (projFee: N, costs: number): number | null => (has(projFee) ? projFee - costs : null)

/** Stated by the reference: "The accepted fee, less the costs logged". Null until revenue is set. */
export const profit = (revenue: N, costs: number): number | null => (has(revenue) ? revenue - costs : null)

/** last offer ÷ cash MAO — UNVERIFIED formula. */
export const offerPct = (lastOffer: N, cashMao: N): number | null => (has(lastOffer) && has(cashMao) && cashMao > 0 ? lastOffer / cashMao : null)

/** Demo-only helper (UNVERIFIED): ARV × 70% − rehab − target fee. Cash MAO is a stored field and is not derived by default. */
export const offerCalculator = (arv: N, rehab: N, targetFee: N, arvPct: number = workspaceSettings.calculator.arvPct): number | null =>
  has(arv) ? Math.round(arv * arvPct - (rehab ?? 0) - (targetFee ?? 0)) : null

export const runDealMathChecks = (): { name: string; pass: boolean }[] => [
  { name: 'underMao 539,674 − 425,000 = 114,674', pass: underMao(539674, 425000) === 114674 },
  { name: 'openAt 539,674 × 95% ≈ 512,690', pass: openAt(539674, 0.95) === 512690 },
  { name: 'underMao null when a value is missing', pass: underMao(null, 5) === null },
  { name: 'profit is null without revenue', pass: profit(null, 100) === null },
  { name: 'profit = revenue − costs', pass: profit(20000, 1500) === 18500 },
  { name: 'projProfit = projFee − costs', pass: projProfit(15000, 500) === 14500 },
  { name: 'totalCosts sums expenses', pass: totalCosts([{ amount: 100 }, { amount: 250 }]) === 350 },
]
