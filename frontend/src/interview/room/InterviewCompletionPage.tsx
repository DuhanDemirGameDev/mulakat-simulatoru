import { ArrowRight, Check, Flag, House } from 'lucide-react'
import { Link, useParams } from 'react-router'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { cn } from '@/lib/utils'

import { useInterviewDraft } from '../InterviewDraftProvider'
import { interviewModes, roles } from '../draft'
import { formatElapsed } from '../session'

const primaryLink = 'inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover'
const reportLink = 'inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-control border border-input bg-card px-4 py-2 text-sm font-semibold hover:bg-background'

export function InterviewCompletionPage() {
  const { id } = useParams()
  const { completion } = useInterviewDraft()

  if (!import.meta.env.DEV || !completion || completion.sessionId !== id) {
    return (
      <Card className="mx-auto w-full max-w-xl">
        <CardHeader>
          <h1 className="text-2xl font-semibold tracking-tight">Mülakat Özeti</h1>
          <p className="text-sm font-semibold">Bu oturum için geçerli bir özet bulunamadı.</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {import.meta.env.DEV ? 'Demo özetleri yalnızca geçici oturumda görüntülenebilir.' : 'Mülakat sonuçları, oturum hizmeti bağlandığında görüntülenebilecek.'}
          </p>
        </CardHeader>
        <CardContent><Link to="/panel" className={primaryLink}>Ana Sayfaya Dön</Link></CardContent>
      </Card>
    )
  }

  const { configuration, reason } = completion
  const completed = reason === 'completed'
  const Icon = completed ? Check : Flag
  const role = roles.find((value) => value.id === configuration.roleId)
  const mode = interviewModes.find((value) => value.id === configuration.mode)

  return (
    <div className="mx-auto grid w-full max-w-2xl gap-4">
      <Card className="gap-5">
        <CardHeader className="gap-3 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={cn('grid size-12 shrink-0 place-items-center rounded-card', completed ? 'bg-success-surface text-success-foreground' : 'bg-primary-light text-primary-hover')}>
              <Icon aria-hidden="true" className="size-6" />
            </span>
            <Badge variant="info">Geliştirme demosu</Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {completed ? 'Mülakatın Tamamlandı!' : 'Mülakatı Erken Bitirdin'}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {completed ? 'Demo soru akışını tamamladın. Oturumunun özetini aşağıda inceleyebilirsin.'
              : 'Demo oturumu soru akışı tamamlanmadan sona erdi. İlerlediğin adımlar özette yer alıyor.'}
          </p>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="rounded-card border border-border bg-background p-4">
            <h2 className="mb-3 text-lg font-semibold">Oturum Özeti</h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-muted-foreground">Mülakat süresi</dt><dd className="mt-1 font-semibold tabular-nums">{formatElapsed(completion.elapsedMs)}</dd></div>
              <div><dt className="text-xs text-muted-foreground">İlerlenen sorular</dt><dd className="mt-1 font-semibold tabular-nums">{completion.progressedQuestions} / {completion.totalQuestions}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Mülakat modu</dt><dd className="mt-1 font-medium">{mode?.label}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Oturum durumu</dt><dd className="mt-1 font-medium">{completed ? 'Tamamlandı' : 'Erken sonlandırıldı'}</dd></div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Hedef pozisyon</dt>
                <dd className="mt-1 font-medium wrap-anywhere">{role?.label}{configuration.jobTitle ? ` · ${configuration.jobTitle}` : ''}</dd>
              </div>
            </dl>
          </div>
          <p id="demo-report-note" className="text-sm leading-relaxed text-muted-foreground">
            Bu özet soru akışındaki ilerlemeyi gösterir. Yanıtlar değerlendirilmedi. Geri bildirim raporu henüz hazır değil.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/panel" className={primaryLink}><House aria-hidden="true" className="size-4" /> Ana Sayfaya Dön</Link>
            <Link to={`/mulakat/${id}/rapor`} className={reportLink} aria-describedby="demo-report-note">
              Geri Bildirim Raporu <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
