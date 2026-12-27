import { Plus } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link } from 'react-router'

import { Card, CardHeader } from '@/components/ui/card'

const DevelopmentHistory = import.meta.env.DEV ? lazy(() => import('./DevelopmentHistory')) : null

export function InterviewHistoryPage() {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Mülakat Geçmişi</h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Önceki mülakatları ve erişilebilir geri bildirim raporlarını incele.
          </p>
        </div>
        <Link to="/mulakat/yeni" className="inline-flex min-h-11 items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover">
          <Plus aria-hidden="true" className="size-4" /> Yeni Mülakat
        </Link>
      </div>
      {import.meta.env.DEV && DevelopmentHistory ? (
        <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Mülakat geçmişi yükleniyor…</p>}>
          <DevelopmentHistory />
        </Suspense>
      ) : (
        <Card className="max-w-2xl">
          <CardHeader>
            <h2 className="text-lg font-semibold">Mülakat geçmişi henüz kullanıma açık değil.</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Hesap ve mülakat hizmetleri bağlandığında, hesabına ait geçmiş mülakatlar burada listelenecek.
            </p>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}
