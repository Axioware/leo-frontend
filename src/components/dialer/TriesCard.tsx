import { FormRow, selectCls } from '@/components/dialer/FormRow'
import { useDialerStore } from '@/stores/dialer.store'

export function TriesCard() {
  const c = useDialerStore((s) => s.config)
  const { setConfig } = useDialerStore.getState()
  return (
    <>
      <FormRow label="Tries per person per day"><select aria-label="Tries per person per day" className={selectCls} value={c.triesPerDay} onChange={(e) => setConfig({ triesPerDay: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'try' : 'tries'} a day</option>)}</select></FormRow>
      <FormRow label="Wait between tries"><select aria-label="Wait between tries" className={selectCls} value={c.waitHours} onChange={(e) => setConfig({ waitHours: Number(e.target.value) })}>{[1, 2, 4, 6, 8, 24].map((h) => <option key={h} value={h}>{h} {h === 1 ? 'hour' : 'hours'}</option>)}</select></FormRow>
      <FormRow label="Numbers"><select aria-label="Numbers" className={selectCls} value={c.numbers} onChange={(e) => setConfig({ numbers: e.target.value as 'all' | 'primary' })}><option value="all">All numbers (up to 3)</option><option value="primary">Primary number only</option></select></FormRow>
      <FormRow label="Rest after a conversation" info="After you talk to someone, they are left alone for this long."><select aria-label="Rest after a conversation" className={selectCls} value={c.restDays} onChange={(e) => setConfig({ restDays: Number(e.target.value) })}>{[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d} days</option>)}</select></FormRow>
      <FormRow label="Stop after" info="Total tries on a lead before the dialer gives up on it."><select aria-label="Stop after" className={selectCls} value={c.stopAfter} onChange={(e) => setConfig({ stopAfter: Number(e.target.value) })}>{[3, 5, 8, 10, 15, 20].map((n) => <option key={n} value={n}>{n} tries</option>)}</select></FormRow>
    </>
  )
}
