import {
  ChartNoAxesColumnIncreasing, ChevronRight, CircleCheck,
  Clock3, FileText, History, UserRound,
} from 'lucide-react'
import { lazy, Suspense } from 'react'
import { Link, useSearchParams } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

import { InterviewWelcomeCard } from './InterviewWelcomeCard'
import { RecentInterviews } from './RecentInterviews'
import { demoInterviews, formatDate, formatDuration, scoreFormat, summarizeInterviews } from './interviews'

const InterviewProgressChart = lazy(() => import('./InterviewProgressChart'))

const quickActions = [
  { title: 'Özgeçmişlerimi Yönet', path: '/ozgecmisler', icon: FileText },
  { title: 'Mülakat Geçmişini Gör', path: '/gecmis', icon: History },
  { title: 'Profilimi Düzenle', path: '/profil', icon: UserRound },
]

export function DashboardPage() {
  const [params] = useSearchParams()
  const showDemo = import.meta.env.DEV && params.get('durum') !== 'yeni'
  const { completedCount, averageScore, practiceMinutes, points, recent } =
    summarizeInterviews(showDemo ? demoInterviews : [])
  const stats = [
    { label: 'Tamamlanan Mülakat', value: String(completedCount), icon: CircleCheck },
    { label: 'Ortalama İçerik Puanı', value: averageScore === null ? 'Puan yok' : `${scoreFormat.format(averageScore)} / 100`, icon: ChartNoAxesColumnIncreasing },
    { label: 'Toplam Pratik Süresi', value: formatDuration(practiceMinutes), icon: Clock3 },
  ]

  return (
    <div className="grid gap-5 sm:gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Hoş geldiniz!</h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Mülakatlara hazırlan, düzenli pratik yap ve gelişimini takip et.
          </p>
        </div>
        {showDemo && <Badge variant="info">Örnek veriler</Badge>}
      </header>

      <InterviewWelcomeCard />

      <dl aria-label="Mülakat özeti" className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="relative gap-1 py-4 pr-4 pl-17 sm:px-4 lg:px-5">
            <dt className="text-sm font-medium text-muted-foreground">
              <span aria-hidden="true" className="absolute top-1/2 left-4 grid size-10 -translate-y-1/2 place-items-center rounded-control bg-primary-light text-primary sm:static sm:mb-3 sm:translate-y-0">
                <Icon className="size-5" />
              </span>
              {label}
            </dt>
            <dd className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{value}</dd>
          </Card>
        ))}
      </dl>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-6">
        <section aria-labelledby="dashboard-chart-heading" className="min-w-0">
          <Card className="h-full gap-3">
            <CardHeader>
              <h2 id="dashboard-chart-heading" className="text-lg font-semibold">İçerik Puanı Gelişimi</h2>
              <p className="text-sm text-muted-foreground">
                {points.length === 1 ? 'Bir içerik puanı mevcut. Gelişimi görmek için yeni bir prova tamamla.' : 'Tamamlanan mülakatların içerik puanları (0–100).'}
              </p>
            </CardHeader>
            <CardContent className="min-w-0">
              {points.length ? (
                <>
                  <p id="dashboard-chart-summary" className="sr-only">
                    {points.map((point) => `${formatDate(point.completedOn)}, ${point.title}, 100 üzerinden ${scoreFormat.format(point.score)}`).join('; ')}
                  </p>
                  <Suspense fallback={<p role="status" className="h-57 text-sm text-muted-foreground">Grafik yükleniyor…</p>}>
                    <InterviewProgressChart points={points} />
                  </Suspense>
                </>
              ) : (
                <div className="grid min-h-36 content-center justify-items-start gap-2 rounded-control border border-dashed border-border bg-background p-4">
                  <ChartNoAxesColumnIncreasing aria-hidden="true" className="size-5 text-primary" />
                  <p className="text-sm font-semibold">Henüz içerik puanı yok.</p>
                  <p className="text-sm text-muted-foreground">Puanlanan ilk mülakatın burada görünecek.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <section aria-labelledby="quick-actions-heading" className="min-w-0">
          <Card className="h-full gap-3">
            <CardHeader>
              <h2 id="quick-actions-heading" className="text-lg font-semibold">Hızlı İşlemler</h2>
            </CardHeader>
            <CardContent>
              <ul className="grid gap-2">
                {quickActions.map(({ title, path, icon: Icon }) => (
                  <li key={path}>
                    <Link to={path} className="flex min-h-14 items-center gap-3 rounded-control border border-border px-3 py-2 text-sm font-semibold hover:bg-primary-light hover:text-primary-hover">
                      <span className="grid size-8 shrink-0 place-items-center rounded-control bg-primary-light text-primary">
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">{title}</span>
                      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>
      </div>

      <RecentInterviews records={recent} />

    </div>
  )
}
