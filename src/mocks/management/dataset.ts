import { generateDataset } from '@/mocks/management/generator'
import type { Dataset } from '@/mocks/management/types'

let cached: Dataset | null = null

/** Deterministic seeded dataset, built once per page load. */
export function getDataset(): Dataset {
  cached ??= generateDataset()
  return cached
}
