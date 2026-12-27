import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

const steps = ['Yapılandırma', 'Hazırlık', 'Mülakat']

export function InterviewSteps({ current }: { current: 0 | 1 }) {
  return (
    <ol aria-label="Mülakat adımları" className="grid grid-cols-3 gap-1 rounded-card border border-border bg-card p-2 shadow-sm sm:gap-2">
      {steps.map((step, index) => (
        <li key={step} aria-current={index === current ? 'step' : undefined}
          className={cn(
            'flex min-w-0 flex-col items-center gap-1.5 rounded-control px-1 py-2 text-center text-xs sm:flex-row sm:gap-2 sm:px-3 sm:text-left sm:text-sm',
            index === current ? 'bg-primary-light font-semibold text-primary-hover' : 'font-medium text-muted-foreground',
          )}
        >
          <span aria-hidden="true" className={cn(
            'grid size-5 shrink-0 place-items-center rounded-full text-xs sm:size-6',
            index === current ? 'bg-primary text-white' : 'bg-background text-foreground',
            index < current && 'bg-success-surface text-success-foreground',
          )}>
            {index < current ? <Check className="size-4" /> : index + 1}
          </span>
          {step}{index < current && <span className="sr-only"> tamamlandı</span>}
        </li>
      ))}
    </ol>
  )
}
