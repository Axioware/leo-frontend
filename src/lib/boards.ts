import { pipelines, pipelineOfStage, stageById } from '@/mocks/crm/pipelines'

export const boardList = pipelines
export const stageLabel = (stageId: string) => { const s = stageById(stageId); const p = pipelineOfStage(stageId); return s ? `${p?.name} → ${s.name}` : stageId || '—' }
export const allStageOptions = pipelines.flatMap((p) => p.stages.map((s) => ({ id: s.id, label: `${p.name} → ${s.name}` })))
export const boardForStage = (stageId: string) => pipelineOfStage(stageId)

/** One select listing every column grouped by board. */
export function stageOptionGroups() { return pipelines.map((p) => ({ board: p.name, stages: p.stages })) }
