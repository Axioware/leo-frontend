import { useMemo, useState, type KeyboardEvent } from 'react'

export interface PickerItem { id: string; label: string; sub?: string; insert: string }

interface Options { text: string; setText: (t: string) => void; trigger: '{' | '/'; items: PickerItem[] }

/** Typing the trigger character opens a filtered list; Up/Down/Enter/Tab pick, Esc closes. */
export function useTokenPicker({ text, setText, trigger, items }: Options) {
  const [active, setActive] = useState(0)
  const [dismissed, setDismissed] = useState<string | null>(null)
  const re = trigger === '{' ? /\{(\w*:?\w*)$/ : /(?:^|\s)\/(\S*)$/
  const m = text.match(re)
  const query = m?.[1] ?? ''
  const filtered = useMemo(() => items.filter((i) => i.label.toLowerCase().includes(query.toLowerCase()) || i.id.toLowerCase().includes(query.toLowerCase())).slice(0, 8), [items, query])
  const open = !!m && filtered.length > 0 && dismissed !== text

  const pick = (item: PickerItem) => {
    const token = trigger === '{' ? `{${query}` : `/${query}`
    setText(text.slice(0, text.length - token.length) + item.insert)
    setActive(0)
  }
  const onKeyDown = (e: KeyboardEvent): boolean => {
    if (!open) return false
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % filtered.length); return true }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + filtered.length) % filtered.length); return true }
    if ((e.key === 'Enter' && !e.metaKey && !e.ctrlKey) || e.key === 'Tab') { e.preventDefault(); pick(filtered[Math.min(active, filtered.length - 1)]); return true }
    if (e.key === 'Escape') { e.preventDefault(); setDismissed(text); return true }
    return false
  }
  return { open, items: filtered, active: Math.min(active, Math.max(0, filtered.length - 1)), pick, onKeyDown }
}
