import { Badge } from '@/components/ui/badge'

export function VirtualInterviewer() {
  return (
    <figure className="overflow-hidden rounded-card border border-border bg-card shadow-sm">
      <div className="grid aspect-[2/1] place-items-center overflow-hidden bg-foreground">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 560 280" className="h-full w-full">
          <defs>
            <pattern id="interviewer-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M28 0H0V28" fill="none" stroke="var(--secondary)" strokeOpacity=".13" />
            </pattern>
          </defs>
          <rect width="560" height="280" fill="url(#interviewer-grid)" />
          <circle cx="280" cy="132" r="106" fill="var(--primary)" opacity=".18" />
          <circle cx="280" cy="132" r="106" fill="none" stroke="var(--secondary)" strokeOpacity=".4" />
          <circle cx="280" cy="132" r="82" fill="var(--primary-hover)" opacity=".72" />
          <path d="M177 104v-30h30m146 0h30v30m0 80v30h-30m-146 0h-30v-30" fill="none" stroke="var(--secondary)" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" />
          <circle cx="280" cy="112" r="31" fill="var(--primary-light)" />
          <path d="M221 192c4-31 27-48 59-48s55 17 59 48z" fill="var(--secondary)" />
          <path d="m265 151 15 17 15-17m-15 17v24" fill="none" stroke="var(--primary-hover)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M72 140h68m280 0h68" stroke="var(--secondary)" strokeOpacity=".4" strokeWidth="2" strokeDasharray="4 8" />
        </svg>
      </div>
      <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
        <p className="text-sm font-semibold">Sanal Mülakatçı</p>
        <Badge>Geçici demo avatarı</Badge>
      </figcaption>
    </figure>
  )
}
