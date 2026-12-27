import { cva, type VariantProps } from 'class-variance-authority'
import { LoaderCircle } from 'lucide-react'
import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-semibold motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-white enabled:hover:bg-primary-hover',
        secondary: 'bg-primary-light text-primary-hover enabled:hover:bg-secondary enabled:hover:text-foreground',
        outline: 'border border-input bg-card text-foreground enabled:hover:bg-background',
        ghost: 'text-primary-hover enabled:hover:bg-primary-light',
        destructive: 'bg-error text-white enabled:hover:bg-error-foreground',
      },
    },
    defaultVariants: { variant: 'primary' },
  },
)

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & {
  loading?: boolean
}

export function Button({
  className, variant, type = 'button', loading = false, disabled, children, ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      data-slot="button"
      type={type}
      className={cn(buttonVariants({ variant }), className)}
      disabled={disabled || loading}
      aria-busy={loading || props['aria-busy']}
    >
      {loading && <LoaderCircle aria-hidden="true" className="motion-safe:animate-spin" />}
      {children}
    </button>
  )
}
