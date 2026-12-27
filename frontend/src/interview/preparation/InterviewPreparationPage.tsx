import { ArrowLeft, ArrowRight, CameraOff, ClipboardList, ShieldCheck } from 'lucide-react'
import { useRef } from 'react'
import { Link, useNavigate } from 'react-router'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

import { InterviewSteps } from '../InterviewSteps'
import { useInterviewDraft } from '../InterviewDraftProvider'
import { interviewModes, roles, type DemoCv, type PreparationConfiguration } from '../draft'
import { DeviceCheckCard } from './DeviceCheckCard'
import { useMediaDevice } from './useMediaDevice'
import { formatCvSize } from '@/cv/files'

const editLink = 'inline-flex min-h-11 w-fit items-center gap-2 rounded-control text-sm font-semibold text-primary-hover hover:underline'

export function InterviewPreparationPage() {
  const { preparation, cvs } = useInterviewDraft()
  const role = roles.find((option) => option.id === preparation?.roleId)
  const mode = interviewModes.find((option) => option.id === preparation?.mode)
  const cv = cvs.find((record) => record.id === preparation?.cvId)
  const valid = preparation && role && mode && preparation.language === 'tr'
    && preparation.jobTitle.length <= 120 && (preparation.cvId === null || cv)

  if (!import.meta.env.DEV || !valid) {
    return (
      <div className="grid gap-5">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Mülakata Hazırlan</h1>
        <Card className="max-w-2xl">
          <CardHeader>
            <h2 className="text-lg font-semibold">
              {import.meta.env.DEV ? 'Geçerli bir mülakat yapılandırması yok.' : 'Mülakat hazırlığı henüz kullanıma açık değil.'}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {import.meta.env.DEV
                ? 'Hazırlığa geçmek için pozisyonu ve mülakat modunu yapılandırma ekranında seç.'
                : 'Bu adım, hesap ve mülakat hizmetleri bağlandığında açılacak.'}
            </p>
          </CardHeader>
          <CardContent>
            <Link to="/mulakat/yeni" className={editLink}>
              <ArrowLeft aria-hidden="true" className="size-4" /> Yapılandırmaya Dön
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <PreparationChecks configuration={preparation} roleLabel={role.label} modeLabel={mode.label} cv={cv} />
}

function PreparationChecks({ configuration, roleLabel, modeLabel, cv }: {
  configuration: PreparationConfiguration
  roleLabel: string
  modeLabel: string
  cv?: DemoCv
}) {
  const { switchPreparationToAudio, startDemo } = useInterviewDraft()
  const navigate = useNavigate()
  const camera = useMediaDevice('video')
  const microphone = useMediaDevice('audio')
  const audioNotice = useRef<HTMLDivElement>(null)
  const cameraRequired = configuration.mode === 'camera-audio'
  const microphoneReady = microphone.state.status === 'active'
  const cameraReady = cameraRequired && camera.state.status === 'active'
  const ready = microphoneReady && (!cameraRequired || cameraReady)
  const readinessMessage = ready ? 'Gerekli cihazlar hazır. Demo mülakata geçebilirsin.'
    : !microphoneReady && cameraRequired && !cameraReady ? 'Devam etmek için mikrofonu ve kamerayı etkinleştir.'
      : !microphoneReady ? 'Devam etmek için mikrofonu etkinleştir.'
        : 'Devam etmek için kamerayı etkinleştir veya yalnızca sesli moda geç.'

  function start() {
    if (!ready) return
    const handoff = startDemo({ microphone: microphone.isLive(), camera: cameraRequired && camera.isLive() })
    if (!handoff) return
    microphone.stop()
    camera.stop()
    void navigate(`/mulakat/oturum/${handoff.sessionId}`)
  }

  return (
    <div className="grid gap-5 sm:gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Mülakata Hazırlan</h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Mülakat ayarlarını gözden geçir ve başlamadan önce cihazlarını kontrol et.
        </p>
      </div>
      <InterviewSteps current={1} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-5">
          {cameraRequired ? (
            <DeviceCheckCard kind="video" check={camera} onAudioOnly={() => {
              camera.stop()
              switchPreparationToAudio()
              requestAnimationFrame(() => audioNotice.current?.focus())
            }} />
          ) : (
            <Alert ref={audioNotice} tabIndex={-1}>
              <CameraOff aria-hidden="true" />
              <AlertDescription>Yalnızca sesli mod etkin. Kamera ve görsel analiz kullanılmaz.</AlertDescription>
            </Alert>
          )}
          <DeviceCheckCard kind="audio" check={microphone} />
          <Card className="gap-3">
            <CardHeader><h2 className="text-lg font-semibold">Hazırlık İpuçları</h2></CardHeader>
            <CardContent className="grid gap-3">
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
                <li>Sessiz bir ortam seç.</li>
                {cameraRequired && <li>İyi aydınlatılmış bir yerde kamerayı göz hizasına yerleştir.</li>}
                <li>Mikrofonu kontrol etmek için normal sesinle konuş.</li>
              </ul>
              <Separator />
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-primary" />
                Bu hazırlık adımında kamera ve mikrofon yalnızca yerel önizleme için kullanılır. Medya kaydedilmez veya sunucuya gönderilmez.
              </p>
            </CardContent>
          </Card>
        </div>
        <Card className="gap-4 xl:sticky xl:top-5">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardList aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <h2 className="text-lg font-semibold">Mülakat Özeti</h2>
              </div>
              <Badge variant="info">Geliştirme demosu</Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4">
            <dl className="grid gap-3 text-sm">
              <div><dt className="text-xs text-muted-foreground">Pozisyon</dt><dd className="mt-0.5 font-medium">{roleLabel}</dd></div>
              {configuration.jobTitle && <div><dt className="text-xs text-muted-foreground">İlan başlığı</dt><dd className="mt-0.5 font-medium wrap-anywhere">{configuration.jobTitle}</dd></div>}
              <div><dt className="text-xs text-muted-foreground">Mod</dt><dd className="mt-0.5 font-medium">{modeLabel}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Dil</dt><dd className="mt-0.5 font-medium">Türkçe</dd></div>
              <div>
                <dt className="text-xs text-muted-foreground">Özgeçmiş</dt>
                <dd className="mt-0.5 font-medium wrap-anywhere">
                  {cv ? <>{cv.name}<span className="block text-xs font-normal text-muted-foreground">{cv.format} · {formatCvSize(cv.size)} · Örnek kayıt</span></> : 'Seçilmedi'}
                </dd>
              </div>
            </dl>
            <Link to="/mulakat/yeni" className={editLink}>
              <ArrowLeft aria-hidden="true" className="size-4" /> Ayarları Düzenle
            </Link>
            <Separator />
            <p id="preparation-readiness" role="status" className="text-sm leading-relaxed text-muted-foreground">{readinessMessage}</p>
            <Button className="min-h-11" disabled={!ready} aria-describedby="preparation-readiness" onClick={start}>
              Mülakatı Başlat <ArrowRight aria-hidden="true" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
