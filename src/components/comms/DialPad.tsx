import { useRef } from 'react'

const KEYS: [string, string][] = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']]

export function DialPadKey({ digit, letters, onPress }: { digit: string; letters: string; onPress: (c: string) => void }) {
  const timer = useRef<number | null>(null)
  const longFired = useRef(false)
  const down = () => {
    longFired.current = false
    if (digit === '0') timer.current = window.setTimeout(() => { longFired.current = true; onPress('+') }, 500)
  }
  const up = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null }
  return (
    <button
      type="button" aria-label={digit === '*' ? 'Star' : digit === '#' ? 'Pound' : `${digit} ${letters}`.trim()}
      onPointerDown={down} onPointerUp={up} onPointerLeave={up} onClick={() => { if (!longFired.current) onPress(digit) }}
      className="flex h-12 flex-col items-center justify-center rounded-xl border border-line bg-surface text-lg font-semibold hover:bg-ink/10 focus-visible:outline-1 focus-visible:outline-brand active:bg-ink/20"
    >
      {digit}<span className="-mt-0.5 text-[8px] font-medium tracking-widest text-muted">{letters}</span>
    </button>
  )
}

export function DialPad({ onPress }: { onPress: (c: string) => void }) {
  return <div className="grid grid-cols-3 gap-2" role="group" aria-label="Dial pad">{KEYS.map(([d, l]) => <DialPadKey key={d} digit={d} letters={l} onPress={onPress} />)}</div>
}
