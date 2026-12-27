import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import { cn } from '@/lib/utils'

const sections = ['Genel Bakış', 'İçerik Analizi', 'Konuşma Analizi', 'Görsel Analiz'] as const
export type ReportSection = (typeof sections)[number]

export function ReportTabs({ panels }: { panels: Record<ReportSection, ReactNode> }) {
  const prefix = useId()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const [active, setActive] = useState(0)

  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = sections.length
    const destination = event.key === 'ArrowRight' ? (index + 1) % count
      : event.key === 'ArrowLeft' ? (index + count - 1) % count
        : event.key === 'Home' ? 0
          : event.key === 'End' ? count - 1
            : null
    if (destination === null) return
    event.preventDefault()
    setActive(destination)
    tabs.current[destination]?.focus()
  }

  return (
    <div className="grid gap-4">
      <div role="tablist" aria-label="Rapor bölümleri" className="grid grid-cols-2 gap-1 rounded-card border border-border bg-card p-1.5 shadow-xs sm:grid-cols-4">
        {sections.map((section, index) => (
          <button
            key={section}
            ref={(element) => { tabs.current[index] = element }}
            type="button"
            role="tab"
            id={`${prefix}-tab-${index}`}
            aria-controls={`${prefix}-panel-${index}`}
            aria-selected={index === active}
            tabIndex={index === active ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(event) => move(event, index)}
            className={cn('min-h-11 rounded-control px-2 py-2 text-sm font-semibold',
              index === active ? 'bg-primary-light text-primary-hover' : 'text-muted-foreground hover:bg-background hover:text-primary-hover')}
          >
            {section}
          </button>
        ))}
      </div>
      {sections.map((section, index) => (
        <div key={section} role="tabpanel" id={`${prefix}-panel-${index}`} aria-labelledby={`${prefix}-tab-${index}`}
          tabIndex={0} hidden={index !== active} className="min-w-0 rounded-card">
          {index === active && panels[section]}
        </div>
      ))}
    </div>
  )
}
