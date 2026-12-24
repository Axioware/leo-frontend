import type { ReactNode } from 'react'
import { brand } from '@/config/brand'

/** Centred card on the app's shell background, for the sign-in and workspace pages. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4" style={{ background: 'var(--shell-bg)' }}>
      <div className="w-full max-w-sm space-y-6">
        <div className="flex items-center justify-center gap-1 text-[22px] leading-none font-semibold text-white">
          {brand.name}
          <span className="mt-1 size-1.5 rounded-full bg-brand" aria-hidden />
        </div>
        <section className="space-y-4 rounded-xl border border-line bg-surface p-6 shadow-soft">
          <div className="space-y-1">
            <h1 className="text-lg font-semibold text-ink">{title}</h1>
            {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
          </div>
          {children}
        </section>
      </div>
    </main>
  )
}

export function AuthMessage({ tone = 'info', children }: { tone?: 'info' | 'error'; children: ReactNode }) {
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={tone === 'error' ? 'rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger' : 'rounded-lg border border-line bg-paper px-3 py-2 text-xs text-muted'}>
      {children}
    </p>
  )
}
