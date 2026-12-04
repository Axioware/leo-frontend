export interface ImportState {
  where: 'file' | 'crm'
  kind: 'new' | 'update'
  hasFile: 'yes' | 'template'
  fileName: string
  pipelineId: string
  stageId: string
  vendor: string
  dates: 'now' | 'column' | 'spread'
  reps: 'round' | 'one'
  repId: string
  tasks: 'none' | 'followup'
  mapping: Record<string, string>
  dupes: 'skip' | 'update' | 'add'
}

export const fakeHeaders = ['First Name', 'Last Name', 'Phone', 'Email', 'Street', 'City', 'State', 'Zip', 'Asking']
export const targetFields = ['(skip)', 'First name', 'Last name', 'Phone', 'Email', 'Street', 'City', 'State', 'Zip', 'Asking price']
export const defaultMapping = (): Record<string, string> => Object.fromEntries(fakeHeaders.map((h, i) => [h, targetFields[i + 1]]))
export const stepNames = ['File', 'Where they go', 'Vendor', 'Dates', 'Reps', 'Tasks', 'Mapping', 'Already in Atlas', 'Review']
export const IMPORT_ROWS = 15
export const IMPORT_DUPES = 3
