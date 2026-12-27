import { CalendarDays, ChartNoAxesColumnIncreasing, Clock3, Info, ListChecks } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { formatDate, formatDuration, scoreFormat } from '@/dashboard/interviews'
import { useInterviewDraft } from '@/interview/InterviewDraftProvider'
import { interviewModes, roles } from '@/interview/draft'
import { formatElapsed, type DemoCompletion } from '@/interview/session'

import { getExampleReport } from './exampleReports'
import { ReportActions, ReportUnavailable } from './ReportNavigation'
import { ContentAnalysisPanel, ReportOverview, SpeechAnalysisPanel, VisualAnalysisPanel } from './ReportPanels'
import { ReportTabs } from './ReportTabs'
import type { FeedbackReport } from './types'

function fromCompletion(completion: DemoCompletion): FeedbackReport | null {
  const { configuration } = completion
  const role = roles.find((item) => item.id === configuration.roleId)
  const mode = interviewModes.find((item) => item.id === configuration.mode)
  if (!role || !mode || !Number.isFinite(completion.endedAt)) return null

  return {
    source: 'session',
    session: {
      id: completion.sessionId,
      role: role.label,
      jobTitle: configuration.jobTitle,
      mode: mode.id,
      language: configuration.language,
      elapsedMs: completion.elapsedMs,
      endedOn: new Date(completion.endedAt).toISOString(),
      reason: completion.reason,
      progress: { progressed: completion.progressedQuestions, total: completion.totalQuestions },
    },
    content: { status: 'unavailable', reason: 'not-analyzed' },
    speech: { status: 'unavailable', reason: 'not-analyzed' },
    visual: { status: 'unavailable', reason: mode.id === 'audio-only' ? 'audio-only' : 'not-analyzed' },
  }
}

export default function DevelopmentReport({ id }: { id: string }) {
  const { completion } = useInterviewDraft()
  const report = completion?.sessionId === id ? fromCompletion(completion) : getExampleReport(id)
  if (!report) return <ReportUnavailable development />

  const { session } = report
  const example = report.source === 'example'
  const mode = interviewModes.find((item) => item.id === session.mode)
  const metrics = [
    { label: 'Mülakat Süresi', value: example ? formatDuration(session.elapsedMs / 60_000) : formatElapsed(session.elapsedMs), icon: Clock3 },
    { label: 'Soru İlerlemesi', value: session.progress ? `${session.progress.progressed} / ${session.progress.total}` : 'Bilgi yok', icon: ListChecks },
    { label: 'İçerik Puanı', value: report.content.status === 'available' ? `${scoreFormat.format(report.content.data.score)} / 100` : 'Puan yok', icon: ChartNoAxesColumnIncreasing },
  ]

  return (
    <div className="grid gap-5">
      <section aria-label="Oturum bilgileri" className="grid gap-3 rounded-card border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold wrap-anywhere sm:text-xl">{session.role}</h2>
            {session.jobTitle && <p className="mt-0.5 text-sm text-muted-foreground wrap-anywhere">{session.jobTitle}</p>}
          </div>
          <Badge variant={session.reason === 'ended-early' ? 'warning' : 'success'}>
            {session.reason === 'ended-early' ? 'Erken sonlandırıldı' : 'Tamamlandı'}
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <time dateTime={session.endedOn} className="inline-flex items-center gap-1.5">
            <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-primary" /> {formatDate(session.endedOn)}
          </time>
          <span>{mode?.label}</span>
          <span>Türkçe</span>
        </div>
        <p className="text-xs text-muted-foreground wrap-anywhere">Oturum kimliği: {session.id}</p>
      </section>

      <Alert>
        <Info aria-hidden="true" />
        <AlertDescription>
          {example
            ? 'Bu rapordaki analiz sonuçları örnek verilerden oluşmaktadır. Gerçek mülakat performansınızı yansıtmaz.'
            : 'Bu raporda yalnızca demo oturumunun bilgileri gösteriliyor. Yanıtlar kaydedilmedi veya değerlendirilmedi. Soru ilerlemesi, yanıtlanan soru sayısını göstermez.'}
        </AlertDescription>
      </Alert>

      <dl aria-label="Oturum özeti" className="grid gap-3 sm:grid-cols-3">
        {metrics.map(({ label, value, icon: Icon }) => (
          <Card key={label} className="relative gap-1 py-4 pr-4 pl-16 sm:px-4 lg:pl-16">
            <dt className="text-sm font-medium text-muted-foreground">
              <span aria-hidden="true" className="absolute top-1/2 left-4 grid size-9 -translate-y-1/2 place-items-center rounded-control bg-primary-light text-primary sm:static sm:mb-2 sm:translate-y-0 lg:absolute lg:mb-0 lg:-translate-y-1/2">
                <Icon className="size-5" />
              </span>
              {label}
            </dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </Card>
        ))}
      </dl>

      <ReportTabs panels={{
        'Genel Bakış': <ReportOverview report={report} />,
        'İçerik Analizi': <ContentAnalysisPanel analysis={report.content} />,
        'Konuşma Analizi': <SpeechAnalysisPanel analysis={report.speech} />,
        'Görsel Analiz': <VisualAnalysisPanel analysis={report.visual} />,
      }} />
      <ReportActions />
    </div>
  )
}
