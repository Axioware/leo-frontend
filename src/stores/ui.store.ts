import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { initialRecentSearches, initialUnreadIds } from '@/mocks/shell'

export type Theme = 'dark' | 'light'

interface UiState {
  /** null = no saved preference; viewport decides. */
  sidebarCollapsed: boolean | null
  theme: Theme
  presentationMode: boolean
  paletteOpen: boolean
  mobileNavOpen: boolean
  recentSearches: string[]
  unreadIds: string[]
  toast: string | null
  toastAction: { label: string; onClick: () => void } | null

  toggleSidebar: (currentlyCollapsed: boolean) => void
  toggleTheme: () => void
  togglePresentationMode: () => void
  setPaletteOpen: (open: boolean) => void
  setMobileNavOpen: (open: boolean) => void
  removeRecentSearch: (text: string) => void
  clearRecentSearches: () => void
  markAllRead: () => void
  showToast: (message: string | null, action?: { label: string; onClick: () => void }) => void
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: null,
      theme: 'dark',
      presentationMode: false,
      paletteOpen: false,
      mobileNavOpen: false,
      recentSearches: initialRecentSearches,
      unreadIds: initialUnreadIds,
      toast: null,
      toastAction: null,

      toggleSidebar: (currentlyCollapsed) => set({ sidebarCollapsed: !currentlyCollapsed }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      togglePresentationMode: () => set((s) => ({ presentationMode: !s.presentationMode })),
      setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      removeRecentSearch: (text) => set((s) => ({ recentSearches: s.recentSearches.filter((r) => r !== text) })),
      clearRecentSearches: () => set({ recentSearches: [] }),
      markAllRead: () => set({ unreadIds: [] }),
      showToast: (toast, action) => set({ toast, toastAction: action ?? null }),
    }),
    {
      name: 'ui-store',
      partialize: (s) => ({
        sidebarCollapsed: s.sidebarCollapsed,
        theme: s.theme,
        presentationMode: s.presentationMode,
        recentSearches: s.recentSearches,
        unreadIds: s.unreadIds,
      }),
    },
  ),
)
