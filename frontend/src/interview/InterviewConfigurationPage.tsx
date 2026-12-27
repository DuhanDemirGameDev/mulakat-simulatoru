import { ArrowRight, ClipboardList, Mic, Video } from 'lucide-react'
import { useRef, useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

import { useInterviewDraft } from './InterviewDraftProvider'
import { interviewModes, roles } from './draft'

const steps = ['Yapılandırma', 'Hazırlık', 'Mülakat']
const selectStyle = 'min-h-11 w-full min-w-0 rounded-control border border-input bg-card px-3 py-2 text-sm shadow-xs aria-invalid:border-error'

export function InterviewConfigurationPage() {
  const { draft, cvs, updateDraft, selectCv, savePreparation, resetDraft } = useInterviewDraft()
  const navigate = useNavigate()
  const [attempted, setAttempted] = useState(false)
  const roleInput = useRef<HTMLSelectElement>(null)
  const firstMode = useRef<HTMLInputElement>(null)
  const roleError = attempted && !draft.roleId
  const modeError = attempted && !draft.mode
  const selectedCv = cvs.find((cv) => cv.id === draft.cvId)
  const role = roles.find((option) => option.id === draft.roleId)
  const mode = interviewModes.find((option) => option.id === draft.mode)

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!import.meta.env.DEV) return
    setAttempted(true)

    if (savePreparation()) {
      void navigate('/mulakat/hazirlik')
    } else {
      requestAnimationFrame(() => {
        if (!draft.roleId) roleInput.current?.focus()
        else if (!draft.mode) firstMode.current?.focus()
      })
    }
  }

  return (
    <div className="grid gap-5 sm:gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Yeni Mülakat</h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Hedef pozisyonu, görüşme biçimini ve kullanmak istediğin özgeçmişi belirle.
        </p>
      </div>
      <ol aria-label="Mülakat adımları" className="grid grid-cols-3 gap-1 rounded-card border border-border bg-card p-2 shadow-sm sm:gap-2">
        {steps.map((step, index) => (
          <li key={step} aria-current={index === 0 ? 'step' : undefined}
            className={cn(
              'flex min-w-0 flex-col items-center gap-1.5 rounded-control px-1 py-2 text-center text-xs sm:flex-row sm:gap-2 sm:px-3 sm:text-left sm:text-sm',
              index === 0 ? 'bg-primary-light font-semibold text-primary-hover' : 'font-medium text-muted-foreground',
            )}
          >
            <span className={cn('grid size-5 shrink-0 place-items-center rounded-full text-xs sm:size-6', index === 0 ? 'bg-primary text-white' : 'bg-background text-foreground')}>
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      <form aria-label="Mülakat yapılandırması" onSubmit={submit} noValidate className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-5">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Hedef Pozisyon</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">Prova yapmak istediğin rolü seç.</p>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="interview-role">Pozisyon</Label>
                <select
                  id="interview-role"
                  ref={roleInput}
                  required
                  value={draft.roleId}
                  aria-invalid={roleError || undefined}
                  aria-describedby={roleError ? 'interview-role-error' : undefined}
                  className={selectStyle}
                  onChange={(event) => {
                    const roleId = roles.find((option) => option.id === event.target.value)?.id ?? ''
                    updateDraft({ roleId })
                  }}
                >
                  <option value="">Pozisyon seç</option>
                  {roles.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
                {roleError && <p id="interview-role-error" className="text-sm text-error-foreground">Bir hedef pozisyon seç.</p>}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="interview-job-title">İlan başlığı <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label>
                <Input
                  id="interview-job-title"
                  className="min-h-11"
                  maxLength={120}
                  value={draft.jobTitle}
                  onChange={(event) => updateDraft({ jobTitle: event.target.value })}
                  aria-describedby="interview-job-title-hint"
                />
                <p id="interview-job-title-hint" className="text-xs text-muted-foreground">En fazla 120 karakter. Seçilen rolü değiştirmez.</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Mülakat Tercihleri</h2>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-background px-3 py-2.5">
                <span className="text-sm font-medium">Mülakat dili</span><Badge>Türkçe</Badge>
              </div>
              <fieldset aria-describedby={modeError ? 'interview-mode-help interview-mode-error' : 'interview-mode-help'}>
                <legend className="text-sm font-semibold">Mülakat modu</legend>
                <p id="interview-mode-help" className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Cihaz kontrolleri ve izin istekleri hazırlık adımında yapılacak.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {interviewModes.map((option, index) => {
                    const Icon = index === 0 ? Video : Mic
                    return (
                      <label key={option.id} className={cn(
                        'relative flex min-w-0 cursor-pointer items-start gap-2.5 rounded-control border p-3 motion-safe:transition-colors hover:border-primary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary',
                        draft.mode === option.id ? 'border-primary bg-primary-light' : 'border-input',
                      )}>
                        <input
                          ref={index === 0 ? firstMode : undefined}
                          type="radio"
                          name="interview-mode"
                          value={option.id}
                          checked={draft.mode === option.id}
                          required
                          aria-invalid={modeError || undefined}
                          aria-labelledby={`mode-label-${option.id}`}
                          aria-describedby={`mode-note-${option.id}${modeError ? ' interview-mode-error' : ''}`}
                          className="mt-0.5 size-4 shrink-0 accent-primary"
                          onChange={() => updateDraft({ mode: option.id })}
                        />
                        <span className="grid min-w-0 gap-1">
                          <Icon aria-hidden="true" className="mb-1 size-4 text-primary" />
                          <span id={`mode-label-${option.id}`} className="text-sm font-semibold">{option.label}</span>
                          <span id={`mode-note-${option.id}`} className="text-xs leading-relaxed text-muted-foreground">{option.description}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                {modeError && <p id="interview-mode-error" className="mt-2 text-sm text-error-foreground">Bir mülakat modu seç.</p>}
              </fieldset>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">İsteğe Bağlı Özgeçmiş</h2>
            </CardHeader>
            <CardContent className="grid gap-2">
              <Label htmlFor="interview-cv">Özgeçmiş seçimi</Label>
              <select
                id="interview-cv"
                className={selectStyle}
                value={selectedCv?.id ?? ''}
                onChange={(event) => selectCv(event.target.value || null)}
                aria-describedby="interview-cv-hint"
              >
                <option value="">Özgeçmiş kullanma</option>
                {cvs.map((cv) => <option key={cv.id} value={cv.id}>{cv.name}</option>)}
              </select>
              <p id="interview-cv-hint" className="text-xs leading-relaxed text-muted-foreground">
                {cvs.length ? 'Bu aşamada yalnızca örnek özgeçmişler seçilebilir.' : 'Seçilebilir örnek özgeçmiş yok. Özgeçmiş kullanmadan devam edebilirsin.'}
              </p>
              <Link to="/ozgecmisler" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-control text-sm font-semibold text-primary-hover hover:underline">
                Özgeçmişlerimi Yönet <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </Link>
            </CardContent>
          </Card>
        </div>
        <Card className="gap-4 xl:sticky xl:top-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ClipboardList aria-hidden="true" className="size-5 shrink-0 text-primary" />
              <h2 className="text-lg font-semibold">Yapılandırma Özeti</h2>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4">
            <dl className="grid gap-3 text-sm">
              <div><dt className="text-xs text-muted-foreground">Pozisyon</dt><dd className="mt-0.5 font-medium">{role?.label ?? 'Seçilmedi'}</dd></div>
              {draft.jobTitle.trim() && <div><dt className="text-xs text-muted-foreground">İlan başlığı</dt><dd className="mt-0.5 font-medium wrap-anywhere">{draft.jobTitle.trim()}</dd></div>}
              <div><dt className="text-xs text-muted-foreground">Dil</dt><dd className="mt-0.5 font-medium">Türkçe</dd></div>
              <div><dt className="text-xs text-muted-foreground">Mod</dt><dd className="mt-0.5 font-medium">{mode?.label ?? 'Seçilmedi'}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Özgeçmiş</dt><dd className="mt-0.5 font-medium wrap-anywhere">{selectedCv?.name ?? 'Kullanılmayacak'}</dd></div>
            </dl>
            <Separator />
            <Alert className="px-3 py-2">
              <AlertDescription className="text-xs">
                {import.meta.env.DEV ? 'Geliştirme demosu. Bu adım mülakat oturumu oluşturmaz.' : 'Mülakat hazırlığı hizmeti henüz kullanıma açık değil.'}
              </AlertDescription>
            </Alert>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Link to="/panel" onClick={resetDraft} className="inline-flex min-h-11 items-center rounded-control px-2 text-sm font-semibold text-primary-hover hover:bg-primary-light">
                İptal
              </Link>
              <Button type="submit" disabled={!import.meta.env.DEV} className="min-h-11">
                Hazırlığa Geç <ArrowRight aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
