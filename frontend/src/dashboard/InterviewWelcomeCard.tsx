import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'

import { Card } from '@/components/ui/card'

export function InterviewWelcomeCard() {
  return (
    <Card className="relative isolate overflow-hidden border-primary bg-primary px-5 py-6 text-white sm:px-7 sm:py-8">
      <div className="relative z-10 grid justify-items-start gap-3 md:max-w-[62%]">
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Bir sonraki mülakatına hazırlan</h2>
        <p className="max-w-md text-sm leading-relaxed text-white">
          Pozisyonuna uygun sorularla prova yap ve yanıtlarını geri bildirimle geliştir.
        </p>
        <Link
          to="/mulakat/yeni"
          className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-control bg-card px-4 py-2 text-sm font-semibold text-primary-hover outline-white hover:bg-primary-light focus-visible:outline-white"
        >
          Yeni Mülakat Başlat <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>
      <svg aria-hidden="true" focusable="false" viewBox="0 0 280 170" className="pointer-events-none absolute right-4 top-1/2 hidden w-55 -translate-y-1/2 md:block xl:right-12">
        <circle cx="150" cy="85" r="78" fill="white" opacity=".08" />
        <circle cx="150" cy="85" r="78" fill="none" stroke="white" opacity=".2" />
        <path d="M12 47h76m-55-12h32m137 107h63m-46 12h24" fill="none" stroke="white" strokeOpacity=".25" strokeLinecap="round" />
        <rect x="59" y="28" width="162" height="112" rx="12" fill="var(--primary-hover)" />
        <rect x="53" y="22" width="162" height="112" rx="12" fill="var(--primary-light)" />
        <path d="M53 42h162" stroke="var(--secondary)" strokeOpacity=".55" />
        <g fill="var(--secondary)">
          <circle cx="67" cy="32" r="2.5" /><circle cx="76" cy="32" r="2.5" /><circle cx="85" cy="32" r="2.5" />
        </g>
        <rect x="64" y="51" width="83" height="72" rx="7" fill="var(--card)" />
        <rect x="154" y="51" width="50" height="31" rx="6" fill="var(--card)" />
        <path d="M164 63h29m-29 8h21" stroke="var(--secondary)" strokeWidth="3" strokeLinecap="round" />
        <rect x="154" y="89" width="50" height="34" rx="6" fill="var(--card)" />
        <path d="M162 106h5l4-8 5 16 5-12 3 4h12" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="105" cy="78" r="11" fill="var(--secondary)" />
        <path d="M84 113c2-12 10-18 21-18s19 6 21 18" fill="var(--primary-hover)" />
        <rect x="193" y="102" width="55" height="36" rx="8" fill="var(--primary-hover)" />
        <path d="M204 112h33m-33 8h23m-23 8h15" stroke="white" strokeOpacity=".75" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </Card>
  )
}
