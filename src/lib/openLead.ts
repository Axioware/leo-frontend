import type { NavigateFunction } from 'react-router-dom'
import { useCrmStore } from '@/stores/crm.store'

/** Report rows come from separate sample data; open the matching CRM lead if one exists, else the board. */
export function openLeadByName(navigate: NavigateFunction, name: string, toast: (m: string) => void) {
  const hit = useCrmStore.getState().leads.find((l) => l.name === name)
  if (hit) { navigate(`/leads/${hit.id}`); return }
  toast('Simulated: this report row is sample data, so Acquisitions opened instead.')
  navigate('/pipeline')
}
