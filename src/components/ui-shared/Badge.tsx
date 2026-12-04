import type { ComponentProps } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva('inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold', {
  variants: {
    variant: {
      neutral: 'bg-ink/10 text-muted',
      accent: 'bg-brand/15 text-brand',
      success: 'bg-success/15 text-success',
      danger: 'bg-danger/15 text-danger',
    },
  },
  defaultVariants: { variant: 'neutral' },
})

export function Badge({ className, variant, ...props }: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
