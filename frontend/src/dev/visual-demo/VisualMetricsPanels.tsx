import { useMemo, useState } from 'react'
import { Activity, Braces, Clipboard, Crop, Move3d } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

import { poseThresholdsDeg, type FaceMeasurements, type HeadPose } from './faceMeasurements'
import type { MeasurementSummary, PerformanceMeasurements } from './measurementWindow'

const decimal = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const coefficient = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 })

const poseRows = [
  { axis: 'yaw', label: 'Yatay dönüş (Yaw)', neutral: 'Karşıya dönük', positive: 'Sola dönük', negative: 'Sağa dönük' },
  { axis: 'pitch', label: 'Dikey dönüş (Pitch)', neutral: 'Düz', positive: 'Aşağı dönük', negative: 'Yukarı dönük' },
  { axis: 'roll', label: 'Yana eğim (Roll)', neutral: 'Düz', positive: 'Sağa eğik', negative: 'Sola eğik' },
] as const

function HeadPosePanel({ pose }: { pose: HeadPose | null }) {
  return (
    <Card className="gap-4">
      <CardHeader><h2 className="flex items-center gap-2 text-lg font-semibold"><Move3d aria-hidden="true" className="size-5 text-primary" />Baş Yönü</h2></CardHeader>
      <CardContent>
        <dl className="grid gap-3 text-sm">
          {poseRows.map(({ axis, label, neutral, positive, negative }) => {
            const angle = pose?.[axis]
            const direction = angle === undefined ? '—' : Math.abs(angle) < poseThresholdsDeg[axis] ? neutral : angle > 0 ? positive : negative
            return (
              <div key={axis} className="grid grid-cols-[minmax(0,1fr)_5rem] items-start gap-x-3">
                <dt className="font-medium">{label}</dt>
                <dd className="col-start-2 row-start-1 row-span-2 text-right text-base font-semibold tabular-nums" aria-label={`${label} açısı`}>
                  {angle === undefined ? '—' : `${decimal.format(Math.abs(angle) < 0.05 ? 0 : angle)}°`}
                </dd>
                <dd className="col-start-1 text-muted-foreground">{direction}</dd>
              </div>
            )
          })}
        </dl>
      </CardContent>
    </Card>
  )
}

export function VisualMetricsPanels({ measurements, performance, ready, summary }: {
  measurements: FaceMeasurements | null
  performance: PerformanceMeasurements | undefined
  ready: boolean
  summary: MeasurementSummary | null
}) {
  const framing = measurements?.framing
  const timings = [
    { label: 'Önizleme hızı', value: performance?.preview_fps, unit: 'FPS' },
    { label: 'MediaPipe çıkarım hızı', value: performance?.inference_fps, unit: 'FPS' },
    { label: 'Ortalama çıkarım süresi', value: performance?.mean_inference_ms, unit: 'ms' },
  ]

  return (
    <div className="grid min-w-0 gap-4">
      <HeadPosePanel pose={measurements?.pose ?? null} />
      <Card className="gap-4">
        <CardHeader><h2 className="flex items-center gap-2 text-lg font-semibold"><Crop aria-hidden="true" className="size-5 text-primary" />Kadraj ve Görünürlük</h2></CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">Kadraj durumu</dt>
              <dd className="font-medium">{framing ? framing.inFrame ? 'Yüz kadraj içinde' : 'Yüz kadraj dışında' : '—'}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-muted-foreground">Yüz görünürlük oranı</dt>
              <dd className="font-semibold tabular-nums" aria-label="Yüz görünürlük oranı">{framing ? percent.format(framing.visibilityRatio) : '—'}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Görünürlük, görüntü sınırları içindeki yüz noktalarının oranıdır.</p>
          {summary && (
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border pt-3 text-xs">
              <div><dt>İncelenen kare</dt><dd className="font-semibold tabular-nums">{summary.analyzed_count}</dd></div>
              <div><dt>Yüz algılanan kare</dt><dd className="font-semibold tabular-nums">{summary.face_detected_count}</dd></div>
              <div><dt>Ölçülebilir kare</dt><dd className="font-semibold tabular-nums">{summary.valid_count}</dd></div>
              <div><dt>Kadraja uyan kare</dt><dd className="font-semibold tabular-nums">{summary.adequately_framed_count}</dd></div>
            </dl>
          )}
        </CardContent>
      </Card>
      <Card className="gap-4">
        <CardHeader><h2 className="flex items-center gap-2 text-lg font-semibold"><Activity aria-hidden="true" className="size-5 text-primary" />Performans</h2></CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-sm">
            {timings.map(({ label, value, unit }) => (
              <div key={label} className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-semibold tabular-nums" aria-label={label}>
                  {value == null ? ready ? 'Ölçülüyor…' : '—' : `${decimal.format(value)} ${unit}`}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  )
}

function BlendshapeBars({ scores }: { scores: readonly [string, number][] }) {
  return (
    <ul className="grid gap-2.5">
      {scores.map(([name, value]) => (
        <li key={name} className="grid gap-1.5 text-xs">
          <div className="flex justify-between gap-2"><span className="font-mono wrap-anywhere">{name}</span><span className="font-semibold tabular-nums">{coefficient.format(value)}</span></div>
          <meter min={0} max={1} value={value} aria-label={name}
            className="h-2 w-full [&::-moz-meter-bar]:rounded-full [&::-moz-meter-bar]:bg-primary [&::-webkit-meter-bar]:rounded-full [&::-webkit-meter-bar]:border-0 [&::-webkit-meter-bar]:bg-primary-light [&::-webkit-meter-optimum-value]:rounded-full [&::-webkit-meter-optimum-value]:bg-primary" />
        </li>
      ))}
    </ul>
  )
}

export function BlendshapePanel({ scores }: { scores: FaceMeasurements['blendshapes'] | undefined }) {
  const [expanded, setExpanded] = useState(false)
  const all = [...(scores ?? [])]
  const highest = all.filter(([name, score]) => name !== '_neutral' && score > 0)
    .sort(([, a], [, b]) => b - a).slice(0, 7)

  return (
    <Card className="min-w-0 gap-4">
      <CardHeader>
        <h2 className="text-lg font-semibold">Yüz Hareketi Katsayıları</h2>
        <p className="text-sm text-muted-foreground">MediaPipe katsayıları · 0–1 aralığı</p>
      </CardHeader>
      <CardContent className="grid gap-4">
        {highest.length > 0 ? <BlendshapeBars scores={highest} /> : (
          <p className="text-sm text-muted-foreground">{all.length ? 'Etkin hareket katsayısı bulunamadı.' : 'Katsayılar yüz algılandığında gösterilir.'}</p>
        )}
        <details className="border-t border-border pt-3" onToggle={(event) => setExpanded(event.currentTarget.open)}>
          <summary className="cursor-pointer text-sm font-medium text-primary-hover">Tüm katsayılar ({all.length})</summary>
          {expanded && (
            <div className="mt-3 max-h-80 overflow-y-auto pr-2">
              {all.length ? <BlendshapeBars scores={all.sort(([a], [b]) => a.localeCompare(b))} /> : <p className="text-sm text-muted-foreground">Kullanılabilir katsayı yok.</p>}
            </div>
          )}
        </details>
      </CardContent>
    </Card>
  )
}

export function MeasurementSummaryPanel({ summary, ready }: { summary: MeasurementSummary | null; ready: boolean }) {
  const code = useMemo(() => summary ? JSON.stringify(summary, null, 2) : '', [summary])
  const [copyResult, setCopyResult] = useState<{ summary: MeasurementSummary; message: string } | null>(null)

  async function copy() {
    if (!summary) return
    let message: string
    try {
      await navigator.clipboard.writeText(code)
      message = 'JSON panoya kopyalandı.'
    } catch {
      message = 'Panoya kopyalanamadı. JSON içeriğini elle kopyalayabilirsiniz.'
    }
    setCopyResult({ summary, message })
  }

  return (
    <Card className="min-w-0 gap-4">
      <CardHeader>
        <h2 className="flex items-center gap-2 text-lg font-semibold"><Braces aria-hidden="true" className="size-5 text-primary" />Sayısal JSON Özeti</h2>
        <p className="text-sm text-muted-foreground">Son tamamlanan ölçüm penceresi · yerel demo biçimi</p>
      </CardHeader>
      <CardContent className="grid min-w-0 gap-3">
        <Button variant="outline" className="justify-self-start" disabled={!summary} onClick={() => { void copy() }}>
          <Clipboard aria-hidden="true" /> JSON Kopyala
        </Button>
        {copyResult?.summary === summary && <p role="status" className="text-sm text-muted-foreground">{copyResult?.message}</p>}
        <details className="min-w-0 rounded-control border border-border bg-background p-3">
          <summary className="cursor-pointer text-sm font-medium text-primary-hover">JSON içeriği</summary>
          {code ? <pre className="mt-3 max-h-96 overflow-auto font-mono text-xs leading-relaxed" aria-label="JSON ölçüm özeti"><code>{code}</code></pre> : (
            <p className="mt-2 text-sm text-muted-foreground">{ready ? 'Ölçüm penceresi tamamlanınca gösterilir.' : 'Özet için kamerayı başlatın.'}</p>
          )}
        </details>
      </CardContent>
    </Card>
  )
}
