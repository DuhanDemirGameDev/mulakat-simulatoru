import { ArrowUpRight, ClipboardList } from 'lucide-react'
import { Link } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { formatDate, formatDuration, scoreFormat, type InterviewRecord } from '@/dashboard/interviews'
import { interviewModes } from '@/interview/draft'
import { cn } from '@/lib/utils'
import { hasExampleReport } from '@/report/reportAvailability'

import { historyStatuses } from './historyFilters'

const mobileLabel = 'block text-xs font-medium text-muted-foreground xl:hidden'
const cell = 'grid min-w-0 content-start gap-1 text-sm xl:table-cell xl:px-3 xl:py-3 xl:align-middle'

export function InterviewHistoryTable({ records }: { records: readonly InterviewRecord[] }) {
  return (
    <table role="table" aria-label="Mülakat geçmişi kayıtları" className="block w-full min-w-0 xl:table xl:table-fixed">
      <thead role="rowgroup" className="sr-only bg-background text-left text-xs font-semibold text-muted-foreground xl:not-sr-only xl:table-header-group">
        <tr role="row">
          <th scope="col" role="columnheader" className="w-[21%] rounded-l-control px-3 py-3">Pozisyon</th>
          <th scope="col" role="columnheader" className="w-[14%] px-3 py-3">Tarih</th>
          <th scope="col" role="columnheader" className="w-[15%] px-3 py-3">Mod</th>
          <th scope="col" role="columnheader" className="w-[8%] px-3 py-3">Süre</th>
          <th scope="col" role="columnheader" className="w-[14%] px-3 py-3">Durum</th>
          <th scope="col" role="columnheader" className="w-[12%] px-3 py-3">İçerik Puanı</th>
          <th scope="col" role="columnheader" className="w-[16%] rounded-r-control px-3 py-3">Rapor</th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="grid gap-3 xl:table-row-group xl:divide-y xl:divide-border">
        {records.map((record) => {
          const completed = record.status === 'completed'
          const mode = completed ? interviewModes.find((item) => item.id === record.mode)?.label : undefined
          const date = completed ? formatDate(record.completedOn) : undefined
          const score = completed ? record.contentScore : undefined
          return (
            <tr key={record.id} role="row" className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-3 rounded-card border border-border p-3 sm:p-4 xl:table-row xl:rounded-none xl:border-0 xl:p-0">
              <td role="cell" className={cn(cell, 'col-span-2')}>
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-control bg-primary-light text-primary">
                    <ClipboardList aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold wrap-anywhere">{record.title}</p>
                    {record.jobTitle && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground wrap-anywhere">{record.jobTitle}</p>}
                    <p className="mt-0.5 text-xs text-muted-foreground">{record.type}</p>
                  </div>
                </div>
              </td>
              <td role="cell" className={cell}>
                <span className={mobileLabel} aria-hidden="true">Tarih</span>
                {completed ? <time dateTime={record.completedOn}>{date}</time> : <span className="text-muted-foreground">Tarih yok</span>}
              </td>
              <td role="cell" className={cell}>
                <span className={mobileLabel} aria-hidden="true">Mod</span>
                <span className={mode ? undefined : 'text-muted-foreground'}>{mode ?? 'Belirtilmedi'}</span>
              </td>
              <td role="cell" className={cell}>
                <span className={mobileLabel} aria-hidden="true">Süre</span>
                <span className="tabular-nums">{formatDuration(record.durationMinutes)}</span>
              </td>
              <td role="cell" className={cell}>
                <span className={mobileLabel} aria-hidden="true">Durum</span>
                <Badge variant={completed ? 'success' : 'info'}>{historyStatuses[record.status]}</Badge>
              </td>
              <td role="cell" className={cell}>
                <span className={mobileLabel} aria-hidden="true">İçerik Puanı</span>
                {score === undefined ? <span className="text-muted-foreground">Puan yok</span>
                  : <span className="font-semibold tabular-nums">{scoreFormat.format(score)} / 100</span>}
              </td>
              <td role="cell" className={cn(cell, 'col-span-2 border-t border-border pt-2 xl:border-0')}>
                {hasExampleReport(record) ? (
                  <Link to={`/mulakat/${record.id}/rapor`}
                    aria-label={`Raporu İncele · ${record.title} · ${formatDate(record.completedOn)}`}
                    className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-control px-2 text-sm font-semibold text-primary-hover hover:bg-primary-light">
                    Raporu İncele <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                  </Link>
                ) : <span className="text-xs leading-relaxed text-muted-foreground">Rapor henüz yok</span>}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
