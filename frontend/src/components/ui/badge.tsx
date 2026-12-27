import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold [&>svg]:size-3.5',
  {
    variants: {
      variant: {
        default: 'bg-primary-light text-primary-hover',
        success: 'bg-success-surface text-success-foreground',
        warning: 'bg-warning-surface text-warning-foreground',
        error: 'bg-error-surface text-error-foreground',
        info: 'bg-info-surface text-info-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export function Badge({ className, variant, ...props }: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}
