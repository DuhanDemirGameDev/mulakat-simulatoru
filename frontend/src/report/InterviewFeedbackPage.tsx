import { ClipboardList } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { useParams } from 'react-router'

import { ReportUnavailable } from './ReportNavigation'

const DevelopmentReport = import.meta.env.DEV ? lazy(() => import('./DevelopmentReport')) : null

export function InterviewFeedbackPage() {
  const { id } = useParams()
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-control bg-primary-light text-primary sm:size-12">
          <ClipboardList aria-hidden="true" className="size-5 sm:size-6" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-3xl">Mülakat Geri Bildirim Raporu</h1>
      </div>
      {import.meta.env.DEV && DevelopmentReport && id ? (
        <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Rapor yükleniyor…</p>}>
          <DevelopmentReport key={id} id={id} />
        </Suspense>
      ) : <ReportUnavailable development={import.meta.env.DEV} />}
    </div>
  )
}
