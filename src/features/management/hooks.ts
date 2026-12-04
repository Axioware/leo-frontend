import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { resolveRangeValue, type RangeValue } from '@/lib/date-ranges'
import { getDataset } from '@/mocks/management/dataset'
import type { Dataset } from '@/mocks/management/types'
import { emptyFilters, filtersKey, type Filters, type Mode } from '@/features/management/selectors/metrics'

/** Runs a pure selector over the local dataset. Synchronous, so there is no loading state to fake. No network. */
export function useManagementQuery<T>(key: readonly unknown[], select: (data: Dataset) => T) {
  return useQuery({
    queryKey: ['management', ...key],
    queryFn: () => select(getDataset()),
    initialData: () => select(getDataset()),
    staleTime: Infinity,
    gcTime: 10 * 60_000,
  })
}

export function useReportFilters(initial: RangeValue, initialMode: Mode = 'happened') {
  const [rangeValue, setRangeValue] = useState<RangeValue>(initial)
  const [state, setState] = useState<Omit<Filters, 'range'>>({ mode: initialMode, channels: [], vendors: [], teams: [], reps: [], cameInBy: [] })
  const range = useMemo(() => resolveRangeValue(rangeValue), [rangeValue])
  const filters = useMemo<Filters>(() => ({ ...emptyFilters(range), ...state }), [range, state])
  const patch = useCallback((p: Partial<Filters>) => setState((s) => ({ ...s, ...(p as Partial<Omit<Filters, 'range'>>) })), [])
  return { rangeValue, setRangeValue, range, filters, patch, key: filtersKey(filters) }
}
