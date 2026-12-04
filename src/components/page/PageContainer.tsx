import type { ReactNode } from 'react'

export function PageContainer({ children, minWidth }: { children: ReactNode; minWidth?: number }) {
  return (
    <div className="page-enter" style={minWidth ? { minWidth } : undefined}>
      {children}
    </div>
  )
}
