import { Fragment, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { SubTabs } from '@/components/management/SubTabs'
import { TabHeader } from '@/components/management/TabHeader'
import { Card } from '@/components/ui-shared/Card'
import { acqReps } from '@/mocks/management/people'
import { goalDefs, useGoalsStore, type GoalsMap } from '@/stores/goals.store'
import { cn } from '@/lib/utils'

const schema = z.record(z.string(), z.string().refine((v) => v.trim() === '' || (Number.isFinite(Number(v)) && Number(v) >= 0), 'Must be 0 or more'))
type Values = z.infer<typeof schema>
const cell = (key: string, who: string) => `${key}__${who}`

function toValues(goals: GoalsMap): Values {
  const v: Values = {}
  for (const g of goalDefs) {
    v[cell(g.key, 'everyone')] = goals[g.key]?.everyone != null ? String(goals[g.key].everyone) : ''
    for (const r of acqReps) v[cell(g.key, r.id)] = goals[g.key]?.perRep[r.id] != null ? String(goals[g.key].perRep[r.id]) : ''
  }
  return v
}
const num = (s: string | undefined) => (s == null || s.trim() === '' ? null : Number(s))

export function GoalsTab() {
  const [role, setRole] = useState<'acquisitions' | 'dispositions'>('acquisitions')
  const saved = useGoalsStore((s) => s.goals)
  const setGoals = useGoalsStore((s) => s.setGoals)
  const savedValues = useMemo(() => toValues(saved), [saved])
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: savedValues, values: savedValues })
  const values = watch()

  const stats = useMemo(() => {
    let goal = 0, follows = 0, none = 0, changed = 0
    for (const g of goalDefs) {
      const every = num(values[cell(g.key, 'everyone')])
      for (const who of ['everyone', ...acqReps.map((r) => r.id)]) {
        const id = cell(g.key, who)
        if ((values[id] ?? '') !== (savedValues[id] ?? '')) changed++
        const v = num(values[id])
        if (v != null) goal++
        else if (who !== 'everyone' && every != null) follows++
        else none++
      }
    }
    return { goal, follows, none, changed }
  }, [values, savedValues])

  const onSave = handleSubmit((v) => {
    const next: GoalsMap = {}
    for (const g of goalDefs) {
      const perRep: Record<string, number | null> = {}
      for (const r of acqReps) perRep[r.id] = num(v[cell(g.key, r.id)])
      next[g.key] = { everyone: num(v[cell(g.key, 'everyone')]), perRep }
    }
    setGoals(next)
  })

  const groups = [...new Set(goalDefs.map((g) => g.group))]
  return (
    <>
      <TabHeader title="Goals" description="What each acquisitions rep is measured against on My KPIs and the Scorecards." />
      <SubTabs label="Goal role" value={role} onChange={setRole} tabs={[{ value: 'acquisitions', label: 'Acquisitions' }, { value: 'dispositions', label: 'Dispositions' }]} />
      {role === 'dispositions' ? <Card className="text-xs text-muted">Dispositions goals aren't tracked in this demo. Acquisitions goals feed My KPIs and the Scorecards.</Card> : (
        <form onSubmit={onSave} className="space-y-4">
          <Card>
            <h3 className="text-sm font-semibold">Acquisitions goals from December 2026 on</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted">
              <li>A goal is a monthly number; a week's goal is a quarter of the month's.</li>
              <li>An average or ratio is the same goal every week.</li>
              <li>Net lead → contract colors the two LTC dials and starts on a default of 1:20 until changed.</li>
              <li>A save applies from December 2026 on; earlier months keep their goals.</li>
            </ul>
          </Card>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted" aria-live="polite">
            <span><b className="text-ink">{stats.goal}</b> A goal</span><span><b className="text-ink">{stats.follows}</b> Follows Everyone's</span><span><b className="text-ink">{stats.none}</b> No goal</span>
            <span className={cn(stats.changed && 'text-orange-400')}><b>{stats.changed}</b> Changed, not saved yet</span>
            <span className="ml-auto flex gap-2">
              <button type="button" disabled={!stats.changed} onClick={() => reset(savedValues)} className="h-8 rounded-lg border border-line bg-surface px-3 text-xs disabled:opacity-40">Discard</button>
              <button type="submit" disabled={!stats.changed} className="h-8 rounded-lg bg-brand-strong px-4 text-xs font-medium text-white disabled:opacity-40">Save</button>
            </span>
          </div>
          <Card className="overflow-x-auto p-0">
            <table className="w-full border-separate border-spacing-0 text-xs">
              <thead>
                <tr>
                  <th scope="col" className="text-thead sticky left-0 z-10 bg-thead-bg p-2 text-left">Number</th>
                  <th scope="col" className="text-thead bg-brand/15 p-2 text-left">Everyone — Team default</th>
                  {acqReps.map((r) => <th key={r.id} scope="col" className="text-thead bg-thead-bg p-2 text-left whitespace-nowrap">{r.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {groups.map((grp) => (
                  <Fragment key={grp}>
                    <tr><th colSpan={2 + acqReps.length} scope="colgroup" className="text-eyebrow bg-ink/5 p-2 text-left">{grp}</th></tr>
                    {goalDefs.filter((g) => g.group === grp).map((g) => {
                      const every = num(values[cell(g.key, 'everyone')])
                      return (
                        <tr key={g.key}>
                          <th scope="row" className="sticky left-0 z-10 border-b border-line bg-surface p-2 text-left font-medium"><div>{g.label}</div><div className="text-[10px] font-normal text-muted-2">{g.unit}</div></th>
                          {['everyone', ...acqReps.map((r) => r.id)].map((who) => {
                            const id = cell(g.key, who)
                            const dirty = (values[id] ?? '') !== (savedValues[id] ?? '')
                            return (
                              <td key={who} className={cn('border-b border-line p-1.5', who === 'everyone' && 'bg-brand/5')}>
                                <div className="flex items-center gap-1">
                                  {g.ratio && <span className="text-muted">1:</span>}
                                  <input
                                    {...register(id)} inputMode="decimal" aria-label={`${g.label} — ${who === 'everyone' ? 'Everyone' : acqReps.find((r) => r.id === who)!.name}`}
                                    placeholder={who === 'everyone' ? 'No goal' : every != null ? "Follows Everyone's" : 'No goal'}
                                    className={cn('h-8 w-full min-w-[132px] rounded-md border bg-paper px-2 text-xs placeholder:text-muted-2', dirty ? 'border-orange-400' : errors[id] ? 'border-danger' : 'border-line')}
                                  />
                                </div>
                                {errors[id] && <p className="text-[10px] text-danger">{errors[id]?.message}</p>}
                              </td>
                            )
                          })}
                        </tr>
                      )
                    })}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </Card>
        </form>
      )}
    </>
  )
}
