import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('w-full space-y-5 p-4 sm:p-6 xl:p-8', className)}>{children}</div>
}
