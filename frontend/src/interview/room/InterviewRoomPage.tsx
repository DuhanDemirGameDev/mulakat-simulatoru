import { ArrowLeft, ArrowRight, CameraOff, Clock3, MessagesSquare, ShieldCheck, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

import { useInterviewDraft } from '../InterviewDraftProvider'
import { interviewModes, roles } from '../draft'
import { DeviceCheckCard } from '../preparation/DeviceCheckCard'
import { useMediaDevice } from '../preparation/useMediaDevice'
import {
  demoQuestions, devicesReady, formatElapsed, interviewNow, type CompletionReason, type DemoRoomSession,
} from '../session'
import { VirtualInterviewer } from './VirtualInterviewer'

const backLink = 'inline-flex min-h-11 w-fit items-center gap-2 rounded-control text-sm font-semibold text-primary-hover hover:underline'

export function InterviewRoomPage() {
  const { id } = useParams()
  const { handoff, completion, preparation, cvs } = useInterviewDraft()
  const configuration = handoff?.configuration
  const valid = import.meta.env.DEV && handoff && handoff.sessionId === id && completion?.sessionId !== id && configuration
    && roles.some((role) => role.id === configuration.roleId) && configuration.language === 'tr'
    && configuration.jobTitle.length <= 120
    && interviewModes.some((mode) => mode.id === configuration.mode)
    && devicesReady(configuration.mode, handoff.readiness)
    && (configuration.cvId === null || cvs.some((cv) => cv.id === configuration.cvId))
    && Boolean(demoQuestions[handoff.questionIndex])

  if (valid) return <LiveRoom key={handoff.sessionId} session={handoff} />
  const ended = import.meta.env.DEV && completion?.sessionId === id
  const destination = ended ? `/mulakat/${id}/tamamlandi`
    : import.meta.env.DEV && preparation ? '/mulakat/hazirlik' : '/mulakat/yeni'
  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader>
        <h1 className="text-2xl font-semibold tracking-tight">Mülakat Oturumu</h1>
        <p className="text-sm font-semibold">
          {ended ? 'Bu demo oturumu sona erdi.'
            : import.meta.env.DEV ? 'Geçerli bir demo oturumu bulunamadı.' : 'Mülakat odası henüz kullanıma açık değil.'}
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {ended ? 'Oturumun geçici özetini görüntüleyebilirsin.'
            : import.meta.env.DEV ? 'Bir demo oturumu açmak için mülakat hazırlığına dön.' : 'Oturum hizmeti bağlandığında bu ekran açılacak.'}
        </p>
      </CardHeader>
      <CardContent>
        <Link to={destination} className={backLink}>
          <ArrowLeft aria-hidden="true" className="size-4" />
          {ended ? 'Oturum Özetini Gör' : destination.endsWith('/hazirlik') ? 'Hazırlığa Dön' : 'Yapılandırmaya Dön'}
        </Link>
      </CardContent>
    </Card>
  )
}

function InterviewTimer({ startedAt }: { startedAt: number }) {
  const [elapsed, setElapsed] = useState(() => interviewNow() - startedAt)
  useEffect(() => {
    const interval = window.setInterval(() => setElapsed(interviewNow() - startedAt), 1000)
    return () => window.clearInterval(interval)
  }, [startedAt])
  return <span aria-label={`Geçen süre: ${formatElapsed(elapsed)}`}>{formatElapsed(elapsed)}</span>
}

function LiveRoom({ session }: { session: DemoRoomSession }) {
  const { beginRoom, advanceRoom, switchRoomToAudio, finishRoom } = useInterviewDraft()
  const navigate = useNavigate()
  const microphone = useMediaDevice('audio')
  const camera = useMediaDevice('video')
  const dialog = useRef<HTMLDialogElement>(null)
  const audioNotice = useRef<HTMLDivElement>(null)
  const ending = useRef(false)
  const cameraRequired = session.configuration.mode === 'camera-audio'
  const started = session.startedAt !== null
  const cameraActive = cameraRequired && camera.state.status === 'active'
  const micActive = microphone.state.status === 'active'
  const ready = devicesReady(session.configuration.mode, { microphone: micActive, camera: cameraActive })
  const finalQuestion = session.questionIndex === demoQuestions.length - 1
  const status = started ? (ready ? 'Mülakat sürüyor' : 'Cihaz bekleniyor') : 'Başlamaya hazırlanıyor'

  function liveReadiness() {
    return { microphone: microphone.isLive(), camera: cameraRequired && camera.isLive() }
  }

  function finish(reason: CompletionReason) {
    if (ending.current || !finishRoom(session.sessionId, session.questionIndex, reason, liveReadiness())) return
    ending.current = true
    dialog.current?.close()
    microphone.stop()
    camera.stop()
    void navigate(`/mulakat/${session.sessionId}/tamamlandi`, { replace: true })
  }

  return (
    <div className="grid gap-4 sm:gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-card px-4 py-3 shadow-sm sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-control bg-primary text-white">
            <MessagesSquare aria-hidden="true" className="size-5" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">3D Mülakat Simülatörü</p>
            <h1 className="text-lg font-semibold tracking-tight">Mülakat Odası</h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Badge variant="info">Geliştirme demosu</Badge>
          <span role="status" aria-label="Oturum durumu">
            <Badge variant={started && ready ? 'success' : 'default'}>{status}</Badge>
          </span>
          <span className="flex items-center gap-1.5 text-sm font-medium tabular-nums">
            <Clock3 aria-hidden="true" className="size-4 text-primary" />
            {session.startedAt === null
              ? <span aria-label="Geçen süre: 0 sn">0 sn</span>
              : <InterviewTimer startedAt={session.startedAt} />}
          </span>
          <Button variant="outline" className="min-h-11" disabled={!started} onClick={() => dialog.current?.showModal()}>
            <Square aria-hidden="true" /> Mülakatı Bitir
          </Button>
        </div>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:gap-5">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-5">
          <Card className="gap-3 lg:order-2">
            <CardHeader>
              {started ? (
                <div aria-live="polite" className="grid gap-2">
                  <p className="text-sm font-semibold text-primary-hover">Soru {session.questionIndex + 1} / {demoQuestions.length}</p>
                  <h2 className="text-lg leading-snug font-semibold sm:text-xl">{demoQuestions[session.questionIndex]}</h2>
                </div>
              ) : (
                <h2 className="text-lg font-semibold">Demo mülakata hazırlan</h2>
              )}
            </CardHeader>
            <CardContent className="grid gap-3">
              {started && (
                <progress
                  aria-label="Örnek soru konumu"
                  value={session.questionIndex + 1}
                  max={demoQuestions.length}
                  className="h-2 w-full overflow-hidden rounded-full bg-primary-light [&::-webkit-progress-bar]:bg-primary-light [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary"
                />
              )}
              <p className="text-sm leading-relaxed text-muted-foreground">
                {started
                  ? 'Yanıtını sesli olarak prova et. Hazır olduğunda sonraki adıma kendin geç.'
                  : 'Oda içinde kullanacağın cihazları yeniden etkinleştir. Demo beş örnek sorudan oluşur.'}
              </p>
              {!ready && (
                <Alert role="status" variant={started ? 'warning' : 'info'}>
                  <AlertDescription>
                    {started ? 'Soru akışı duraklatıldı. ' : ''}
                    {cameraRequired ? 'Devam etmek için mikrofonu ve kamerayı etkin tut.' : 'Devam etmek için mikrofonu etkin tut.'}
                  </AlertDescription>
                </Alert>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                {!started && (
                  <Link to="/mulakat/hazirlik" className={backLink}>
                    <ArrowLeft aria-hidden="true" className="size-4" /> Hazırlığa Dön
                  </Link>
                )}
                <Button className="min-h-11" disabled={!ready} onClick={() => {
                  if (!started) beginRoom(session.sessionId, liveReadiness())
                  else if (finalQuestion) finish('completed')
                  else advanceRoom(session.sessionId, session.questionIndex, liveReadiness())
                }}>
                  {started ? finalQuestion ? 'Demo Mülakatı Tamamla' : 'Sonraki Soru' : 'Demo Mülakatı Başlat'}
                  <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            </CardContent>
          </Card>
          <VirtualInterviewer />
        </div>

        <div className="grid min-w-0 gap-4">
          {cameraRequired ? (
            <DeviceCheckCard kind="video" check={camera} title="Aday Önizlemesi" onAudioOnly={() => {
              camera.stop()
              switchRoomToAudio(session.sessionId)
              requestAnimationFrame(() => audioNotice.current?.focus())
            }} />
          ) : (
            <Alert ref={audioNotice} tabIndex={-1}>
              <CameraOff aria-hidden="true" />
              <AlertDescription>Yalnızca sesli mülakat. Kamera ve görsel analiz kullanılmaz.</AlertDescription>
            </Alert>
          )}
          <DeviceCheckCard kind="audio" check={microphone} />
          <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-primary" />
            Görüntü ve ses cihazında kalır. Bu demoda kayıt, aktarım veya yanıt değerlendirmesi yapılmaz.
          </p>
        </div>
      </div>

      <dialog ref={dialog} aria-labelledby="end-interview-title" aria-describedby="end-interview-description"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-border bg-card p-5 text-foreground shadow-lg backdrop:bg-foreground/45 sm:p-6">
        <h2 id="end-interview-title" className="text-lg font-semibold">Demo mülakatı bitirilsin mi?</h2>
        <p id="end-interview-description" className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Bu demo oturumu erken sona erecek. Kamera ve mikrofon kapatılacak.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button autoFocus variant="outline" className="min-h-11" onClick={() => dialog.current?.close()}>Mülakata Dön</Button>
          <Button variant="destructive" className="min-h-11" onClick={() => finish('ended-early')}>Erken Bitir</Button>
        </div>
      </dialog>
    </div>
  )
}
