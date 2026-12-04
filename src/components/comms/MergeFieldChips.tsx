import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { allMergeFields, fieldValues, type MergeContext } from '@/lib/merge-fields'

/** Mono-font chips; click inserts {{field}}, hover shows the fill value from the sample context. */
export function MergeFieldChips({ context, onInsert }: { context: MergeContext; onInsert: (token: string) => void }) {
  const values = fieldValues(context)
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Merge fields">
      {allMergeFields.map((f) => (
        <Tooltip key={f}>
          <TooltipTrigger render={<button type="button" onClick={() => onInsert(`{{${f}}}`)} className="rounded-md border border-line bg-paper px-1.5 py-0.5 font-mono text-[10px] text-brand hover:bg-ink/10" />}>{`{{${f}}}`}</TooltipTrigger>
          <TooltipContent>{values[f] || 'No sample value'}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}
