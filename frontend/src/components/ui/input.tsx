import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      className={cn(
        'min-h-10 w-full min-w-0 rounded-control border border-input bg-card px-3 py-2 text-base shadow-xs placeholder:text-muted-foreground motion-safe:transition-colors enabled:hover:border-foreground aria-invalid:border-error aria-invalid:enabled:hover:border-error disabled:cursor-not-allowed disabled:bg-background disabled:opacity-65 md:text-sm',
        className,
      )}
      {...props}
    />
  )
}
