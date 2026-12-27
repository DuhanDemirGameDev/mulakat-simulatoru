import { ChartNoAxesColumnIncreasing, CircleCheck, Clock3, History, RotateCcw, Search, SearchX } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { demoInterviews, formatDuration, scoreFormat, summarizeInterviews } from '@/dashboard/interviews'
import { interviewModes } from '@/interview/draft'

import { InterviewHistoryTable } from './InterviewHistoryTable'
import { defaultHistoryFilters, filterInterviewHistory, historySortOptions, historyStatuses, type HistoryFilters } from './historyFilters'

const modes = { 'camera-audio': 'Kameralı ve Sesli', 'audio-only': 'Yalnızca Sesli' } as const
const control = 'min-h-11 w-full min-w-0 rounded-control border border-input bg-card px-2.5 py-2 text-sm shadow-xs'

export default function DevelopmentHistory() {
  const [params] = useSearchParams()
  const [filters, setFilters] = useState<HistoryFilters>(defaultHistoryFilters)
  const search = useRef<HTMLInputElement>(null)
  const records = params.get('durum') === 'yeni' ? [] : demoInterviews

  function reset() {
    setFilters(defaultHistoryFilters)
    search.current?.focus()
  }

  if (!records.length) {
    return (
      <Card>
        <CardContent className="grid justify-items-start gap-3 py-3 sm:py-5">
          <span className="grid size-11 place-items-center rounded-control bg-primary-light text-primary">
            <History aria-hidden="true" className="size-5" />
          </span>
          <h2 className="text-lg font-semibold">Henüz geçmiş mülakat yok.</h2>
          <p className="text-sm text-muted-foreground">Önceki mülakatların ve erişilebilir raporların burada listelenecek.</p>
          <Link to="/mulakat/yeni" className="inline-flex min-h-11 items-center rounded-control bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-hover">
            İlk Mülakatını Başlat
          </Link>
        </CardContent>
      </Card>
    )
  }

  const { completedCount, averageScore, practiceMinutes } = summarizeInterviews(records)
  const matches = filterInterviewHistory(records, filters)
  const hasFilters = Boolean(filters.search || filters.mode || filters.status || filters.sort !== 'newest')
  const stats = [
    { label: 'Tamamlanan Mülakat', value: scoreFormat.format(completedCount), icon: CircleCheck },
    { label: 'Ortalama İçerik Puanı', value: averageScore === null ? 'Puan yok' : `${scoreFormat.format(averageScore)} / 100`, icon: ChartNoAxesColumnIncreasing },
    { label: 'Toplam Pratik Süresi', value: formatDuration(practiceMinutes), icon: Clock3 },
  ]

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="info">Örnek veriler</Badge>
        <p className="text-sm text-muted-foreground">Geliştirme örnekleri. Kayıtlar gerçek bir hesaba ait değildir.</p>
      </div>
      <dl aria-label="Tüm geçmişin özeti" className="grid gap-3 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="relative gap-1 py-4 pr-4 pl-16 sm:px-4 xl:pl-16">
            <dt className="text-sm font-medium text-muted-foreground">
              <span aria-hidden="true" className="absolute top-1/2 left-4 grid size-9 -translate-y-1/2 place-items-center rounded-control bg-primary-light text-primary sm:static sm:mb-2 sm:translate-y-0 xl:absolute xl:mb-0 xl:-translate-y-1/2">
                <Icon className="size-5" />
              </span>
              {label}
            </dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </Card>
        ))}
      </dl>

      <Card className="gap-4">
        <CardHeader>
          <h2 className="text-lg font-semibold">Geçmiş Mülakatlar</h2>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div role="group" aria-label="Mülakat geçmişi filtreleri" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,.9fr)_minmax(0,1fr)]">
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="history-search">Pozisyon veya ilan başlığı</Label>
              <div className="relative">
                <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="history-search" ref={search} type="search" placeholder="Pozisyon ara" className="min-h-11 pl-9" value={filters.search}
                  onChange={(event) => setFilters({ ...filters, search: event.target.value })} />
              </div>
            </div>
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="history-mode">Mülakat modu</Label>
              <select id="history-mode" className={control} value={filters.mode}
                onChange={(event) => setFilters({ ...filters, mode: event.target.value as HistoryFilters['mode'] })}>
                <option value="">Tüm Modlar</option>
                {interviewModes.map(({ id }) => <option key={id} value={id}>{modes[id]}</option>)}
              </select>
            </div>
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="history-status">Oturum durumu</Label>
              <select id="history-status" className={control} value={filters.status}
                onChange={(event) => setFilters({ ...filters, status: event.target.value as HistoryFilters['status'] })}>
                <option value="">Tüm Durumlar</option>
                {Object.entries(historyStatuses).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="history-sort">Sırala</Label>
              <select id="history-sort" className={control} value={filters.sort}
                onChange={(event) => setFilters({ ...filters, sort: event.target.value as HistoryFilters['sort'] })}>
                {Object.entries(historySortOptions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
          </div>

          <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p role="status" className="text-sm text-muted-foreground">{scoreFormat.format(matches.length)} mülakat</p>
            {hasFilters && matches.length > 0 && (
              <Button variant="ghost" className="min-h-11 px-2" onClick={reset}>
                <RotateCcw aria-hidden="true" /> Filtreleri Temizle
              </Button>
            )}
          </div>

          {matches.length ? <InterviewHistoryTable records={matches} /> : (
            <div className="grid justify-items-start gap-2 rounded-card border border-dashed border-border bg-background p-4">
              <SearchX aria-hidden="true" className="size-5 text-primary" />
              <h3 className="text-base font-semibold">Eşleşen mülakat bulunamadı.</h3>
              <p className="text-sm text-muted-foreground">Arama metnini değiştir veya filtreleri temizle.</p>
              <Button variant="outline" className="min-h-11" onClick={reset}>Filtreleri Temizle</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
