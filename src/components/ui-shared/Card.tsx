import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface CardProps extends ComponentProps<'div'> {
  glow?: 'gold'
}

export function Card({ className, glow, ...props }: CardProps) {
  return (
    <div
      className={cn('shadow-soft rounded-xl border border-line bg-surface p-5', glow === 'gold' && 'card-glow-gold', className)}
      {...props}
    />
  )
}
