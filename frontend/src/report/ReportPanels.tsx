import { ChevronDown, CircleHelp, Sparkles, Target } from 'lucide-react'
import { lazy, Suspense } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { scoreFormat } from '@/dashboard/interviews'

import type { Criterion, FeedbackReport, Recommendations, SpeechAnalysis, UnavailableReason } from './types'

const ExpressionDistributionChart = lazy(() => import('./ExpressionDistributionChart'))

const unavailable = {
  'not-analyzed': 'Bu demo oturumunda analiz yapılmadı.',
  'no-example': 'Bu örnek mülakat için analiz verisi bulunmuyor.',
  'audio-only': 'Bu mülakat kamerasız yapıldığı için görsel analiz kullanılamıyor.',
} satisfies Record<UnavailableReason, string>

function AnalysisUnavailable({ title, reason }: { title: string; reason: UnavailableReason }) {
  return (
    <Card>
      <CardHeader><h2 className="text-lg font-semibold">{title}</h2></CardHeader>
      <CardContent>
        <div className="flex items-start gap-3 rounded-control border border-dashed border-border bg-background p-4 text-sm leading-relaxed text-muted-foreground">
          <CircleHelp aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
          <p>{unavailable[reason]}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function CriterionList({ criteria }: { criteria: readonly Criterion[] }) {
  return (
    <ul className="grid gap-3" aria-label="Örnek içerik ölçütleri">
      {criteria.map(({ label, score }) => (
        <li key={label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
            <span>{label}</span>
            <span className="shrink-0 font-semibold tabular-nums">{scoreFormat.format(score)} / 100</span>
          </div>
          <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-primary-light">
            <div className="h-full rounded-full bg-primary" style={{ width: `${score}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function FeedbackRecommendations({ feedback }: { feedback: Recommendations }) {
  const sections = [
    { title: 'Örnek Güçlü Yönler', items: feedback.strengths, icon: Sparkles },
    { title: 'Örnek Gelişim Önerileri', items: feedback.improvements, icon: Target },
  ]

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {sections.map(({ title, items, icon: Icon }) => (
        <Card key={title} className="gap-3">
          <CardHeader>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" /> {title}
            </h2>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
              {items.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function speechMetrics(data: SpeechAnalysis) {
  return [
    { label: 'Konuşma hızı', value: `${scoreFormat.format(data.wordsPerMinute)} sözcük/dk`, source: 'Transkript + zaman', detail: 'Sözcük sayısı ve konuşma süresi kullanılarak hesaplanır.' },
    { label: 'Dolgu sözcüğü sayısı', value: `${scoreFormat.format(data.fillerCount)} kez`, source: 'Transkript', detail: 'Belirlenen dolgu sözcüklerinin tanınan konuşmadaki tekrar sayısıdır.' },
    { label: 'Toplam duraklama süresi', value: `${scoreFormat.format(data.pauseSeconds)} sn`, source: 'Akustik sinyal', detail: 'Ses analizinde belirlenen duraklamaların toplam süresidir.' },
  ]
}

export function ReportOverview({ report }: { report: FeedbackReport }) {
  if (report.source === 'session') return <AnalysisUnavailable title="Analiz Durumu" reason="not-analyzed" />

  const content = report.content
  const speech = report.speech
  return (
    <div className="grid gap-4">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {content.status === 'available' ? (
          <Card className="gap-3">
            <CardHeader>
              <h2 className="text-lg font-semibold">İçerik Değerlendirmesi</h2>
              <p className="text-sm text-muted-foreground">Örnek içerik puanı {scoreFormat.format(content.data.score)} / 100</p>
            </CardHeader>
            <CardContent>
              {content.data.criteria?.length
                ? <CriterionList criteria={content.data.criteria} />
                : <p className="text-sm text-muted-foreground">Bu kayıt için ölçüt ayrıntıları bulunmuyor.</p>}
            </CardContent>
          </Card>
        ) : <AnalysisUnavailable title="İçerik Değerlendirmesi" reason={content.reason} />}
        {speech.status === 'available' ? (
          <Card className="gap-3">
            <CardHeader><h2 className="text-lg font-semibold">Konuşma Ölçümleri</h2></CardHeader>
            <CardContent>
              <dl className="grid divide-y divide-border">
                {speechMetrics(speech.data).map(({ label, value }) => (
                  <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-sm font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        ) : <AnalysisUnavailable title="Konuşma Ölçümleri" reason={speech.reason} />}
      </div>
      {content.status === 'available' && content.data.recommendations && <FeedbackRecommendations feedback={content.data.recommendations} />}
    </div>
  )
}

export function ContentAnalysisPanel({ analysis }: { analysis: FeedbackReport['content'] }) {
  if (analysis.status === 'unavailable') return <AnalysisUnavailable title="İçerik Analizi" reason={analysis.reason} />
  const { score, criteria, questions, recommendations } = analysis.data
  return (
    <div className="grid gap-4">
      <Card className="gap-4">
        <CardHeader>
          <h2 className="text-lg font-semibold">İçerik Analizi</h2>
          <p className="text-sm text-muted-foreground">
            Örnek içerik puanı <strong className="text-primary-hover">{scoreFormat.format(score)} / 100</strong>
          </p>
        </CardHeader>
        <CardContent className="grid gap-3">
          {criteria?.length ? (
            <>
              <p className="text-sm text-muted-foreground">Bu ölçütler geçici arayüz örnekleridir.</p>
              <CriterionList criteria={criteria} />
            </>
          ) : <p className="text-sm text-muted-foreground">Bu kayıt için ölçüt ayrıntıları bulunmuyor.</p>}
        </CardContent>
      </Card>
      <Card className="gap-3">
        <CardHeader><h2 className="text-lg font-semibold">Soru Bazında Örnek Geri Bildirim</h2></CardHeader>
        <CardContent className="grid gap-2">
          {questions?.length ? questions.map((item) => (
            <details key={item.question} className="group rounded-control border border-border bg-background">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-control px-3 py-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-primary group-open:rotate-180 motion-safe:transition-transform" />
              </summary>
              <dl className="grid gap-2 border-t border-border px-3 py-3 text-sm leading-relaxed">
                <div><dt className="font-medium">Örnek değerlendirme</dt><dd className="text-muted-foreground">{item.evaluation}</dd></div>
                <div><dt className="font-medium">Örnek öneri</dt><dd className="text-muted-foreground">{item.suggestion}</dd></div>
              </dl>
            </details>
          )) : <p className="text-sm text-muted-foreground">Bu kayıt için soru düzeyinde örnek geri bildirim bulunmuyor.</p>}
        </CardContent>
      </Card>
      {recommendations && <FeedbackRecommendations feedback={recommendations} />}
    </div>
  )
}

export function SpeechAnalysisPanel({ analysis }: { analysis: FeedbackReport['speech'] }) {
  if (analysis.status === 'unavailable') return <AnalysisUnavailable title="Konuşma Analizi" reason={analysis.reason} />
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold">Konuşma Analizi</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Örnek ölçümler, konuşma dökümü ve akustik sinyalden elde edilebilecek verileri gösterir.
        </p>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 md:grid-cols-3">
          {speechMetrics(analysis.data).map(({ label, value, source, detail }) => (
            <div key={label} className="min-w-0 rounded-control border border-border bg-background p-4">
              <dt className="text-sm font-semibold">{label}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
              <dd className="mt-2"><Badge variant="info">{source}</Badge></dd>
              <dd className="mt-2 text-sm leading-relaxed text-muted-foreground">{detail}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}

export function VisualAnalysisPanel({ analysis }: { analysis: FeedbackReport['visual'] }) {
  if (analysis.status === 'unavailable') return <AnalysisUnavailable title="Görsel Analiz" reason={analysis.reason} />
  const { distribution, orientation, framing } = analysis.data
  return (
    <div className="grid gap-4">
      <Card className="gap-3">
        <CardHeader>
          <h2 className="text-lg font-semibold">Gözlemlenebilir İfade Örüntüleri</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Örnek dağılım, depodaki RAVDESS v1 deney etiketlerini kullanır.
          </p>
        </CardHeader>
        <CardContent className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          {distribution.length ? (
            <>
              <Suspense fallback={<p role="status" className="h-49 text-sm text-muted-foreground">Grafik yükleniyor…</p>}>
                <ExpressionDistributionChart distribution={distribution} />
              </Suspense>
              <ul id="expression-distribution-legend" aria-label="İfade dağılımı değerleri" className="grid gap-2 sm:grid-cols-2">
                {distribution.map(({ label, percent, fill }) => (
                  <li key={label} className="flex items-center justify-between gap-1.5 rounded-control border border-border px-2 py-2 text-xs">
                    <span className="flex items-center gap-1.5"><span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: fill }} />{label}</span>
                    <span className="shrink-0 font-semibold tabular-nums">%{scoreFormat.format(percent)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="text-sm text-muted-foreground">İfade dağılımı bulunmuyor.</p>}
        </CardContent>
      </Card>
      <Card className="gap-3">
        <CardHeader><h2 className="text-lg font-semibold">Geometrik Gözlemler</h2></CardHeader>
        <CardContent className="grid gap-4">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div><dt className="text-sm font-semibold">Baş yönü</dt><dd className="mt-1 text-sm text-muted-foreground">{orientation}</dd></div>
            <div><dt className="text-sm font-semibold">Kamera kadrajı</dt><dd className="mt-1 text-sm text-muted-foreground">{framing}</dd></div>
          </dl>
          <Alert><AlertDescription>Bu alanlar geçici örneklerdir. Yüz ifadesi sınıfları kişinin gerçek duygularını, psikolojik durumunu, kişiliğini veya işe uygunluğunu göstermez.</AlertDescription></Alert>
        </CardContent>
      </Card>
    </div>
  )
}
