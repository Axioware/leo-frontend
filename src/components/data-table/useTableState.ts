import { useCallback, useMemo, useState } from 'react'

export interface SortState { id: string; dir: 'asc' | 'desc' }

/** Tiny persisted visible-columns helper. */
function loadVisible(key: string | undefined, fallback: string[]): string[] {
  if (!key) return fallback
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as string[]) : fallback } catch { return fallback }
}

export function useTableState<T>(opts: { storageKey?: string; defaultVisible: string[]; sortValue: (row: T, colId: string) => string | number | null }) {
  const [visible, setVisibleRaw] = useState<string[]>(() => loadVisible(opts.storageKey, opts.defaultVisible))
  const [sort, setSort] = useState<SortState | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const { storageKey, sortValue } = opts

  const setVisible = useCallback((v: string[]) => {
    setVisibleRaw(v)
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify(v))
  }, [storageKey])
  const toggleSort = useCallback((id: string) => setSort((s) => (s?.id !== id ? { id, dir: 'asc' } : s.dir === 'asc' ? { id, dir: 'desc' } : null)), [])
  const toggleRow = useCallback((id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n }), [])
  const sortRows = useCallback((rows: T[]) => {
    if (!sort) return rows
    const k = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const x = sortValue(a, sort.id), y = sortValue(b, sort.id)
      if (x == null && y == null) return 0
      if (x == null) return 1
      if (y == null) return -1
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * k
    })
  }, [sort, sortValue])
  return useMemo(() => ({ visible, setVisible, sort, toggleSort, selected, setSelected, toggleRow, sortRows, clearSelection: () => setSelected(new Set()) }), [visible, setVisible, sort, toggleSort, selected, toggleRow, sortRows])
}
