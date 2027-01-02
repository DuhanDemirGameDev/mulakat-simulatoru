import { useCallback, useState } from 'react'
import { AlertCircle, Camera, CameraOff, ScanFace, ShieldCheck, Square } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { deviceErrors, useMediaDevice } from '@/interview/preparation/useMediaDevice'
import { cn } from '@/lib/utils'

import { useFaceTracking } from './useFaceTracking'
import { BlendshapePanel, MeasurementSummaryPanel, VisualMetricsPanels } from './VisualMetricsPanels'

export function VisualDemoPage() {
  const { state, devices, start, stop } = useMediaDevice('video')
  const [showLandmarks, setShowLandmarks] = useState(true)
  const [trackingError, setTrackingError] = useState<string | null>(null)
  const stream = state.status === 'active' ? state.stream : null
  const requesting = state.status === 'requesting'
  const error = state.status === 'error' ? deviceErrors[state.issue] : trackingError

  const onTrackingFailure = useCallback((message: string) => {
    setTrackingError(message)
    stop()
  }, [stop])
  const { videoRef, canvasRef, ready, snapshot } = useFaceTracking(stream, onTrackingFailure)
  const face = snapshot?.face ?? null
  const measurements = snapshot?.measurements ?? null
  const summary = snapshot?.summary ?? null

  const selectedDevice = state.status === 'active' && devices.some((device) => device.deviceId === state.deviceId)
    ? state.deviceId : ''
  function startCamera(deviceId = '') {
    setTrackingError(null)
    void start(deviceId)
  }

  const cameraStatus = stream ? 'Kamera açık' : requesting ? 'Kamera açılıyor' : 'Kamera kapalı'
  const modelStatus = trackingError ? 'Hata' : ready ? 'Model hazır' : stream ? 'Model yükleniyor…' : 'Beklemede'
  const faceStatus = face === true ? 'Yüz algılandı' : face === false ? 'Yüz bulunamadı' : ready ? 'Kare bekleniyor' : 'Beklemede'

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-8 sm:py-10">
      <header className="grid gap-3 rounded-card border border-border bg-card px-5 py-6 sm:px-8 sm:py-8">
        <span className="grid size-11 place-items-center rounded-control bg-primary-light text-primary" aria-hidden="true">
          <ScanFace className="size-6" />
        </span>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Görsel Analiz Demosu</h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Kamera görüntüsünden baş yönü, kadraj ve yüz hareketleri ölçülür. Duygu çıkarımı yapılmaz.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="grid min-w-0 gap-4">
          <Card className="min-w-0">
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">Kamera Önizlemesi</h2>
              <span role="status" aria-label="Kamera durumu">
                <Badge variant={stream ? 'success' : requesting ? 'info' : 'default'}>{cameraStatus}</Badge>
              </span>
            </CardHeader>
            <CardContent>
              {stream ? (
                <div className="overflow-hidden rounded-control bg-foreground">
                  <div className="relative -scale-x-100">
                    <video ref={videoRef} autoPlay muted playsInline aria-label="Canlı kamera önizlemesi"
                      className="block h-auto w-full [aspect-ratio:auto_16/9]" />
                    <canvas ref={canvasRef} aria-hidden="true"
                      className={cn('pointer-events-none absolute inset-0 size-full', !showLandmarks && 'invisible')} />
                  </div>
                </div>
              ) : (
                <div className="grid aspect-video min-h-40 content-center justify-items-center gap-3 rounded-control border border-dashed border-border bg-background p-4 text-center">
                  <CameraOff aria-hidden="true" className="size-7 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    {requesting ? 'Tarayıcıdaki kamera izni isteğini yanıtlayın.' : 'Önizleme için kamerayı başlatın.'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><h2 className="text-lg font-semibold">Kamera ve Takip</h2></CardHeader>
            <CardContent className="grid min-w-0 gap-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <Button className="min-h-11" disabled={!!stream || requesting} onClick={() => startCamera()}>
                  <Camera aria-hidden="true" /> Kamerayı Başlat
                </Button>
                <Button className="min-h-11" variant="outline" disabled={!stream && !requesting} onClick={stop}>
                  <Square aria-hidden="true" /> Kamerayı Durdur
                </Button>
              </div>

              {devices.length > 1 && (stream || requesting) && (
                <div className="grid min-w-0 gap-2">
                  <Label htmlFor="visual-demo-camera">Kamera seçimi</Label>
                  <select id="visual-demo-camera" value={selectedDevice} disabled={requesting}
                    className="min-h-11 w-full min-w-0 rounded-control border border-input bg-card px-3 py-2 text-sm"
                    onChange={(event) => startCamera(event.target.value)}>
                    <option value="">Tarayıcı varsayılanı</option>
                    {devices.map((device, index) => (
                      <option key={device.deviceId} value={device.deviceId}>{device.label || `Kamera ${index + 1}`}</option>
                    ))}
                  </select>
                </div>
              )}

              <dl className="grid gap-2 border-t border-border pt-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Model</dt>
                  <dd role="status" aria-label="Model durumu">
                    <Badge variant={trackingError ? 'error' : ready ? 'success' : stream ? 'info' : 'default'}>{modelStatus}</Badge>
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Yüz takibi</dt>
                  <dd role="status" aria-label="Yüz takibi durumu">
                    <Badge variant={face === true ? 'success' : face === false ? 'warning' : 'default'}>{faceStatus}</Badge>
                  </dd>
                </div>
              </dl>

              <div className="flex min-h-11 items-center gap-3 border-t border-border pt-3">
                <Checkbox id="visual-demo-landmarks" checked={showLandmarks}
                  onCheckedChange={(checked) => setShowLandmarks(checked === true)} />
                <Label htmlFor="visual-demo-landmarks">Yüz noktalarını göster</Label>
              </div>
            </CardContent>
          </Card>

          {error && (
            <Alert role="alert" variant="error">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Kamera veya takip hatası</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <p className="flex gap-2 px-1 text-sm leading-relaxed text-muted-foreground">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            Kamera görüntüsü bu tarayıcıda işlenir. Görüntü kaydedilmez veya gönderilmez.
          </p>
        </div>
        <VisualMetricsPanels measurements={measurements} performance={snapshot?.performance} ready={ready} summary={summary} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <BlendshapePanel scores={measurements?.blendshapes} />
        <MeasurementSummaryPanel key={ready ? 'active' : 'inactive'} summary={summary} ready={ready} />
      </div>
    </main>
  )
}
