import { ArrowRight, FileText, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { useInterviewDraft } from '@/interview/InterviewDraftProvider'
import type { DemoCv } from '@/interview/draft'

import { CVUploadArea } from './CVUploadArea'
import { formatCvSize } from './files'

export function CVManagementPage() {
  const { cvs, draft, selectCv, removeCv } = useInterviewDraft()
  const [pending, setPending] = useState<DemoCv | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const listHeading = useRef<HTMLHeadingElement>(null)
  const navigate = useNavigate()

  return (
    <div className="grid gap-5 sm:gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Özgeçmişlerim</h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
          Özgeçmiş bilgileri mülakat sorularını kişiselleştirmeye yardımcı olabilir. Özgeçmiş kullanmak isteğe bağlıdır.
        </p>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <CVUploadArea />
        <Card>
          <CardHeader>
            <h2 ref={listHeading} tabIndex={-1} className="text-lg font-semibold">Özgeçmiş Listesi</h2>
            {import.meta.env.DEV && (
              <p className="text-sm leading-relaxed text-muted-foreground">Örnek belgeler seçim akışını göstermek içindir. İşlenmiş belge içermezler.</p>
            )}
          </CardHeader>
          <CardContent className="grid gap-3">
            {cvs.length ? (
              <ul aria-label="Özgeçmiş kayıtları" className="grid gap-3">
                {cvs.map((cv) => (
                  <li key={cv.id} className="grid gap-3 rounded-control border border-border p-3 sm:p-4">
                    <div className="flex items-start gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-control bg-primary-light text-primary">
                        <FileText aria-hidden="true" className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold wrap-anywhere">{cv.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{cv.format} · {formatCvSize(cv.size)}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="info">Örnek kayıt</Badge>
                      {draft.cvId === cv.id && <Badge>Mülakat için seçildi</Badge>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        className="min-h-11"
                        aria-label={`Mülakatta Kullan · ${cv.name}`}
                        onClick={() => {
                          selectCv(cv.id)
                          void navigate('/mulakat/yeni')
                        }}
                      >
                        Mülakatta Kullan
                      </Button>
                      <Button
                        variant="ghost"
                        className="min-h-11"
                        aria-label={`Kaldır · ${cv.name}`}
                        onClick={() => {
                          setPending(cv)
                          dialog.current?.showModal()
                        }}
                      >
                        <Trash2 aria-hidden="true" /> Kaldır
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-control border border-dashed border-border bg-background p-4">
                <p className="text-sm font-semibold">Henüz özgeçmiş bulunmuyor.</p>
                <p className="mt-1 text-sm text-muted-foreground">Mülakatı özgeçmiş eklemeden yapılandırabilirsin.</p>
              </div>
            )}
            <Link to="/mulakat/yeni" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-control text-sm font-semibold text-primary-hover hover:underline">
              Mülakat Yapılandırmasına Geç <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
            </Link>
          </CardContent>
        </Card>
      </div>
      {import.meta.env.DEV && (
        <dialog
          ref={dialog}
          onClose={() => setPending(null)}
          aria-labelledby="cv-remove-title"
          aria-describedby="cv-remove-description"
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-border bg-card p-5 text-foreground shadow-lg backdrop:bg-foreground/45 sm:p-6"
        >
          <h2 id="cv-remove-title" className="text-lg font-semibold">Örnek özgeçmiş kaldırılsın mı?</h2>
          <p id="cv-remove-description" className="mt-2 text-sm leading-relaxed text-muted-foreground wrap-anywhere">
            {pending?.name} listeden ve seçiliyse mülakat taslağından kaldırılacak.
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Button autoFocus variant="outline" className="min-h-11" onClick={() => dialog.current?.close()}>Vazgeç</Button>
            <Button
              variant="destructive"
              className="min-h-11"
              onClick={() => {
                if (pending) removeCv(pending.id)
                dialog.current?.close()
                requestAnimationFrame(() => listHeading.current?.focus())
              }}
            >
              Kaydı Kaldır
            </Button>
          </div>
        </dialog>
      )}
    </div>
  )
}
