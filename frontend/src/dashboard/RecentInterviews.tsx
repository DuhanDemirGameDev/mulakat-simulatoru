import { ArrowRight, ClipboardList } from 'lucide-react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

import { formatDate, scoreFormat, type CompletedInterview } from './interviews'

const row = 'items-center gap-x-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,.85fr)_7rem]'

export function RecentInterviews({ records }: { records: CompletedInterview[] }) {
  return (
    <section aria-labelledby="recent-interviews-heading">
      <Card className="gap-3">
        <CardHeader className="flex flex-wrap items-center justify-between gap-x-4">
          <h2 id="recent-interviews-heading" className="text-lg font-semibold">Son Mülakatlar</h2>
          <Link to="/gecmis" className="inline-flex min-h-11 items-center gap-2 rounded-control text-sm font-semibold text-primary-hover hover:underline">
            Tümünü Gör <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </CardHeader>
        <CardContent>
          {records.length ? (
            <>
              <div className={`hidden rounded-control bg-background px-3 py-2 text-xs font-semibold text-muted-foreground sm:grid ${row}`} aria-hidden="true">
                <span>Mülakat</span><span>Tamamlanma</span><span>İçerik puanı</span><span>Rapor</span>
              </div>
              <ul className="divide-y divide-border" aria-label="Son tamamlanan mülakatlar">
                {records.map((record) => (
                  <li key={record.id} className={`grid ${row} grid-cols-[minmax(0,1fr)_auto] gap-y-1 px-1 py-3 sm:px-3`}>
                    <div className="col-span-2 grid gap-0.5 sm:col-span-1">
                      <p className="text-sm font-semibold">{record.title}</p>
                      <p className="text-xs text-muted-foreground">{record.type}</p>
                    </div>
                    <time className="text-xs text-muted-foreground sm:text-sm" dateTime={record.completedOn}>{formatDate(record.completedOn)}</time>
                    <div className="justify-self-end sm:justify-self-start">
                      {record.contentScore === undefined ? (
                        <span className="text-xs text-muted-foreground">Puan yok</span>
                      ) : (
                        <Badge>
                          <span className="sr-only">İçerik puanı</span>
                          {scoreFormat.format(record.contentScore)} / 100
                        </Badge>
                      )}
                    </div>
                    <Link
                      to={`/mulakat/${record.id}/rapor`}
                      aria-label={`Raporu Gör · ${record.title} · ${formatDate(record.completedOn)}`}
                      className="col-span-2 inline-flex min-h-11 w-fit items-center gap-1.5 rounded-control text-sm font-semibold whitespace-nowrap text-primary-hover hover:underline sm:col-span-1"
                    >
                      Raporu Gör <ArrowRight aria-hidden="true" className="size-3.5 shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="grid justify-items-start gap-2 rounded-control border border-dashed border-border bg-background p-4">
              <ClipboardList aria-hidden="true" className="size-5 text-primary" />
              <p className="text-sm font-semibold">Henüz tamamlanan mülakat yok.</p>
              <p className="text-sm text-muted-foreground">İlk provanı tamamladığında mülakatın burada görünecek.</p>
              <Link to="/mulakat/yeni" className="inline-flex min-h-11 items-center gap-2 rounded-control text-sm font-semibold text-primary-hover hover:underline">
                İlk Mülakatı Başlat <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
