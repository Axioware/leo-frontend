import { Crown } from 'lucide-react'
import { brand } from '@/config/brand'

export function SidebarLogo({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex h-[88px] shrink-0 flex-col justify-center pt-7 pb-6">
      {collapsed ? (
        <Crown className="mx-auto size-6 text-brand" aria-label={brand.name} />
      ) : (
        <div className="px-5">
          <div className="flex items-center gap-1 text-[22px] leading-none font-semibold text-white">
            {brand.name}
            <span className="mt-1 size-1.5 rounded-full bg-brand" aria-hidden />
          </div>
          <div className="mt-1.5 text-[10px] font-medium tracking-widest text-white/45">{brand.orgInitials}</div>
        </div>
      )}
    </div>
  )
}
