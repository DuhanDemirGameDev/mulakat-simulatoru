import { Camera, CameraOff, Mic, MicOff } from 'lucide-react'
import { useEffect, useRef } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Label } from '@/components/ui/label'

import { AudioLevelMeter } from './AudioLevelMeter'
import { deviceErrors, type DeviceKind, type MediaDeviceCheck } from './useMediaDevice'

const copy = {
  video: {
    title: 'Kamera Önizlemesi',
    label: 'Kamera',
    explanation: 'Kamerayı açarak kadrajını ve ışığı kontrol et.',
    enable: 'Kamerayı Etkinleştir',
    stop: 'Kamerayı Durdur',
  },
  audio: {
    title: 'Mikrofon Kontrolü',
    label: 'Mikrofon',
    explanation: 'Her iki mülakat modu için çalışan bir mikrofon gerekir.',
    enable: 'Mikrofonu Etkinleştir',
    stop: 'Mikrofonu Durdur',
  },
} as const

function LiveCamera({ stream }: { stream: MediaStream }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const element = video.current
    if (!element) return
    element.srcObject = stream
    return () => { element.srcObject = null }
  }, [stream])

  return (
    <video ref={video} autoPlay muted playsInline aria-label="Canlı yerel kamera önizlemesi"
      className="aspect-video w-full -scale-x-100 rounded-control bg-foreground object-contain" />
  )
}

export function DeviceCheckCard({ kind, check, onAudioOnly, title }: {
  kind: DeviceKind
  check: MediaDeviceCheck
  onAudioOnly?: () => void
  title?: string
}) {
  const { state, devices, start, stop } = check
  const wording = copy[kind]
  const video = kind === 'video'
  const Icon = video ? Camera : Mic
  const OffIcon = video ? CameraOff : MicOff
  const active = state.status === 'active'
  const requesting = state.status === 'requesting'
  const status = active ? 'Etkin' : requesting ? 'İzin bekleniyor'
    : state.status === 'stopped' ? 'Durduruldu' : state.status === 'error' ? 'Kullanılamıyor' : 'Kapalı'
  const selectedDevice = active && devices.some((device) => device.deviceId === state.deviceId) ? state.deviceId : ''

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
            <h2 className="text-lg font-semibold">{title ?? wording.title}</h2>
          </div>
          <span role="status" aria-label={`${wording.label} durumu`}>
            <Badge variant={active ? 'success' : state.status === 'error' ? 'error' : 'default'}>{status}</Badge>
          </span>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{wording.explanation}</p>
      </CardHeader>
      <CardContent className="grid gap-3">
        {video && (active ? (
          <LiveCamera stream={state.stream} />
        ) : (
          <div className="grid aspect-video min-h-36 content-center justify-items-center gap-2 rounded-control border border-dashed border-border bg-background p-4 text-center">
            <span className="grid size-10 place-items-center rounded-control bg-primary-light text-primary">
              <OffIcon aria-hidden="true" className="size-5" />
            </span>
            <p className="text-sm font-medium">{requesting ? 'Tarayıcıdaki izin isteğini yanıtla.' : 'Kamera önizlemesi kapalı.'}</p>
          </div>
        ))}
        {!video && active && <AudioLevelMeter stream={state.stream} />}
        {!video && requesting && <p className="text-sm text-muted-foreground">Tarayıcıdaki mikrofon izin isteğini yanıtla.</p>}
        {state.status === 'error' && (
          <Alert role="alert" variant="error">
            <AlertDescription>{deviceErrors[state.issue]}</AlertDescription>
          </Alert>
        )}
        {active && devices.length > 1 && (
          <div className="grid gap-2">
            <Label htmlFor={`preparation-device-${kind}`}>{wording.label} seçimi</Label>
            <select
              id={`preparation-device-${kind}`}
              className="min-h-11 w-full min-w-0 rounded-control border border-input bg-card px-3 py-2 text-sm"
              value={selectedDevice}
              onChange={(event) => { void start(event.target.value) }}
            >
              <option value="">Tarayıcı varsayılanı</option>
              {devices.map((device, index) => (
                <option key={device.deviceId} value={device.deviceId}>{device.label || `${wording.label} ${index + 1}`}</option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={active || requesting ? 'outline' : 'secondary'}
            className="min-h-11"
            onClick={active || requesting ? stop : () => { void start() }}
          >
            {active || requesting ? <OffIcon aria-hidden="true" /> : <Icon aria-hidden="true" />}
            {requesting ? 'İsteği İptal Et' : active ? wording.stop : wording.enable}
          </Button>
          {onAudioOnly && (
            <Button variant="ghost" className="min-h-11" onClick={onAudioOnly}>
              Yalnızca Sesliye Geç
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
