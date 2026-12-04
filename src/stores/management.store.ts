import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ManagementState {
  /** Rotation id -> ordered rep ids. */
  rotationOrder: Record<string, string[]>
  setRotationOrder: (rotation: string, order: string[]) => void
}

export const useManagementStore = create<ManagementState>()(
  persist(
    (set) => ({
      rotationOrder: {},
      setRotationOrder: (rotation, order) => set((s) => ({ rotationOrder: { ...s.rotationOrder, [rotation]: order } })),
    }),
    { name: 'management-store' },
  ),
)
