import { addMonths, endOfMonth, format, startOfMonth } from 'date-fns'
import { leadAddress } from '@/lib/crm'
import { getDataset } from '@/mocks/management/dataset'
import { DEMO_NOW } from '@/mocks/now'
import type { ChatContext } from '@/mocks/records/chatAnswers'
import { buildRows, emptyFilters, sumFee } from '@/features/management/selectors/metrics'
import { useCrmStore } from '@/stores/crm.store'

/** Builds the numbers the canned answers quote from the same selectors the reports use. */
export function buildChatContext(): ChatContext {
  const data = getDataset()
  const month = (d: Date) => {
    const row = buildRows(data, emptyFilters({ start: startOfMonth(d), end: endOfMonth(d) }), 'overall')[0]
    return { label: format(d, 'MMMM'), contracts: row.sets.contracts.length, net: row.sets.net.length, profit: sumFee(row.sets.closed) }
  }
  const last = addMonths(DEMO_NOW, -1)
  const from = startOfMonth(last).getTime(), to = endOfMonth(last).getTime()
  const underContractLastMonth = useCrmStore.getState().leads
    .filter((l) => l.dates.underContractOn && l.dates.underContractOn >= from && l.dates.underContractOn <= to && l.money.contractPrice)
    .map((l) => ({ address: leadAddress(l) ?? 'No address yet', seller: l.name, price: l.money.contractPrice ?? 0 }))
  return { thisMonth: month(DEMO_NOW), lastMonth: month(last), underContractLastMonth }
}
