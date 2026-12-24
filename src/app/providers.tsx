import { useEffect } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { ThemeProvider } from '@/components/common/ThemeProvider'
import { queryClient } from '@/lib/query-client'
import { TooltipProvider } from '@/components/ui/tooltip'
import { router } from '@/app/router'
import { useAuthStore } from '@/stores/auth.store'

/** All global providers live here, including the router. */
export function Providers() {
  // Restore a saved session once (a no-op in demo mode; boot() itself ignores repeated calls).
  useEffect(() => {
    void useAuthStore.getState().boot()
  }, [])
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delay={250}>
          <RouterProvider router={router} />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  )
}
