import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export function extractHeadings(md: string): { level: number; text: string; id: string }[] {
  return md.split('\n').map((l) => /^(#{2,3})\s+(.*)$/.exec(l)).filter((m): m is RegExpExecArray => !!m).map((m) => ({ level: m[1].length, text: m[2], id: slugify(m[2]) }))
}

/** Wraps matches of `term` in <mark>. */
function mark(text: string, term?: string): ReactNode {
  if (!term || term.length < 2) return text
  const parts = text.split(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'))
  return parts.map((p, i) => (p.toLowerCase() === term.toLowerCase() ? <mark key={i} data-match className="rounded bg-amber-400/40 px-0.5 text-inherit">{p}</mark> : p))
}

/** Inline: **bold**, *italic* / _italic_, `code`, [text](url). Never renders raw HTML. */
function inline(text: string, term?: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*]+\*|_[^_]+_)/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(<span key={k++}>{mark(text.slice(last, m.index), term)}</span>)
    const t = m[0]
    if (t.startsWith('**')) out.push(<strong key={k++}>{mark(t.slice(2, -2), term)}</strong>)
    else if (t.startsWith('`')) out.push(<code key={k++} className="rounded bg-ink/10 px-1 font-mono text-[0.9em]">{t.slice(1, -1)}</code>)
    else if (t.startsWith('[')) {
      const [, label, url] = /\[([^\]]+)\]\(([^)]+)\)/.exec(t)!
      out.push(url.startsWith('/') ? <Link key={k++} to={url} className="text-brand underline">{label}</Link> : <span key={k++} className="text-brand underline" title="External links are not followed in the demo">{label}</span>)
    } else out.push(<em key={k++}>{mark(t.slice(1, -1), term)}</em>)
    last = m.index + t.length
  }
  if (last < text.length) out.push(<span key={k++}>{mark(text.slice(last), term)}</span>)
  return out
}

interface ListItem { text: string; level: number; ordered: boolean; check: boolean | null }

function renderList(items: ListItem[], term?: string): ReactNode {
  const build = (from: number, level: number): [ReactNode, number] => {
    const ordered = items[from].ordered
    const kids: ReactNode[] = []
    let i = from
    while (i < items.length && items[i].level >= level) {
      if (items[i].level > level) { const [node, next] = build(i, items[i].level); kids.push(<li key={`n${i}`} className="list-none">{node}</li>); i = next; continue }
      const it = items[i]
      kids.push(<li key={i} className={it.check !== null ? 'flex list-none items-center gap-2' : undefined}>{it.check !== null && <input type="checkbox" defaultChecked={it.check} aria-label={it.text} className="accent-[var(--brand-strong)]" />}<span>{inline(it.text, term)}</span></li>)
      i++
    }
    const Tag = ordered ? 'ol' : 'ul'
    return [<Tag key={`l${from}`} className={cn('my-1.5 space-y-1 pl-5', ordered ? 'list-decimal' : 'list-disc')}>{kids}</Tag>, i]
  }
  return build(0, items[0].level)[0]
}

interface Props { text: string; highlight?: string; className?: string }

export function MarkdownRenderer({ text, highlight, className }: Props) {
  const lines = text.split('\n')
  const blocks: ReactNode[] = []
  let i = 0
  let key = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    const h = /^(#{1,3})\s+(.*)$/.exec(line)
    if (h) {
      const lvl = h[1].length
      const cls = lvl === 1 ? 'mt-1 mb-3 text-2xl font-bold' : lvl === 2 ? 'mt-6 mb-2 scroll-mt-20 text-lg font-semibold' : 'mt-4 mb-1.5 scroll-mt-20 text-sm font-semibold'
      blocks.push(<div key={key++} role="heading" aria-level={lvl} id={slugify(h[2])} className={cls}>{inline(h[2], highlight)}</div>); i++; continue
    }
    if (line.startsWith('>')) {
      const qs: string[] = []
      while (i < lines.length && lines[i].startsWith('>')) { qs.push(lines[i].replace(/^>\s?/, '')); i++ }
      const callout = /^\[!(TIP|WARNING)\]\s*(.*)$/.exec(qs[0])
      blocks.push(callout
        ? <aside key={key++} className={cn('my-3 rounded-lg border-l-4 px-3 py-2 text-[13px]', callout[1] === 'TIP' ? 'border-emerald-400 bg-emerald-500/10' : 'border-amber-400 bg-amber-500/10')}><b>{callout[1] === 'TIP' ? 'Tip' : 'Warning'}: </b>{inline(callout[2], highlight)}</aside>
        : <blockquote key={key++} className="my-3 border-l-2 border-line pl-3 text-muted italic">{inline(qs.join(' '), highlight)}</blockquote>)
      continue
    }
    if (line.trim().startsWith('|')) {
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) { if (!/^\|[\s|:-]+\|?$/.test(lines[i].trim())) rows.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())); i++ }
      blocks.push(<table key={key++} className="my-3 w-full border-separate border-spacing-0 overflow-hidden rounded-lg border border-line text-left text-xs"><thead><tr>{rows[0].map((c, j) => <th key={j} scope="col" className="text-thead bg-thead-bg p-2">{inline(c, highlight)}</th>)}</tr></thead><tbody>{rows.slice(1).map((r, j) => <tr key={j}>{r.map((c, k2) => <td key={k2} className="border-t border-line p-2">{inline(c, highlight)}</td>)}</tr>)}</tbody></table>)
      continue
    }
    const li = /^(\s*)(?:(\d+)\.|[-*])\s+(?:\[( |x)\]\s+)?(.*)$/.exec(line)
    if (li) {
      const items: ListItem[] = []
      while (i < lines.length) {
        const m = /^(\s*)(?:(\d+)\.|[-*])\s+(?:\[( |x)\]\s+)?(.*)$/.exec(lines[i])
        if (!m) break
        items.push({ text: m[4], level: Math.floor(m[1].length / 2), ordered: !!m[2], check: m[3] === undefined ? null : m[3] === 'x' })
        i++
      }
      blocks.push(<div key={key++}>{renderList(items, highlight)}</div>)
      continue
    }
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|>|\||\s*(\d+\.|[-*])\s)/.test(lines[i])) { para.push(lines[i]); i++ }
    blocks.push(<p key={key++} className="my-2 leading-relaxed">{inline(para.join(' '), highlight)}</p>)
  }
  return <div className={cn('text-[13px]', className)}>{blocks}</div>
}
