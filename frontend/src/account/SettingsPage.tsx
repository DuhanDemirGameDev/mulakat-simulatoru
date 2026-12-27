import { Camera, Mic, RotateCcw, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { interviewModes, type InterviewMode } from '@/interview/draft'
import { cn } from '@/lib/utils'

import { useAccountDemo } from './AccountDemoProvider'

export function SettingsPage() {
  const { defaultMode, saveDefaultMode } = useAccountDemo()
  const [selected, setSelected] = useState<InterviewMode | null>(defaultMode)
  const [notice, setNotice] = useState('')

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!import.meta.env.DEV || !selected || selected === defaultMode) return
    saveDefaultMode(selected)
    setNotice('Mülakat tercihin geçici olarak kaydedildi.')
  }

  function reset() {
    if (!import.meta.env.DEV) return
    saveDefaultMode(null)
    setSelected(null)
    setNotice('Varsayılan ayarlar geri yüklendi. Yeni mülakatta modu sen seçeceksin.')
  }

  return (
    <div className="grid gap-5 sm:gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Ayarlar</h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Yeni mülakatların başlangıç tercihlerini ve demoda verilerin nasıl kullanıldığını incele.
        </p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="gap-4">
          <CardHeader>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <SlidersHorizontal aria-hidden="true" className="size-5 shrink-0 text-primary" /> Mülakat Tercihleri
            </h2>
            {!import.meta.env.DEV && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Tercihleri kaydetmek için hesap hizmeti bağlantısı gerekiyor.
              </p>
            )}
          </CardHeader>
          <CardContent>
            {import.meta.env.DEV && (
              <form aria-label="Mülakat tercihleri" method="post" onSubmit={save} className="grid gap-4">
                <fieldset aria-describedby="settings-mode-help">
                  <legend className="text-sm font-semibold">Varsayılan mülakat modu</legend>
                  <p id="settings-mode-help" className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Seçimin yalnızca yeni taslaklarda uygulanır. Mevcut taslak ve açık oturum değişmez.
                  </p>
                  <div className="mt-3 grid gap-2.5">
                    {interviewModes.map(({ id, label, description }) => {
                      const Icon = id === 'camera-audio' ? Camera : Mic
                      return (
                        <label key={id} className={cn(
                          'flex min-w-0 cursor-pointer items-start gap-3 rounded-control border px-3 py-3 hover:border-primary focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary',
                          selected === id ? 'border-primary bg-primary-light' : 'border-input',
                        )}>
                          <input
                            type="radio" name="default-mode" value={id}
                            className="mt-0.5 size-4 shrink-0 accent-primary"
                            checked={selected === id} aria-labelledby={`settings-label-${id}`} aria-describedby={`settings-note-${id}`}
                            onChange={() => { setSelected(id); setNotice('') }}
                          />
                          <span className="min-w-0 flex-1">
                            <span id={`settings-label-${id}`} className="block text-sm font-semibold">{label}</span>
                            <span id={`settings-note-${id}`} className="mt-1 block text-xs leading-relaxed text-muted-foreground">{description}</span>
                          </span>
                          <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
                        </label>
                      )
                    })}
                  </div>
                </fieldset>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {defaultMode === null ? 'Kaydedilmiş varsayılan mod yok.' : `Kaydedilen mod: ${interviewModes.find((mode) => mode.id === defaultMode)?.label}`}
                </p>
                <div className="flex items-center justify-between gap-3 rounded-control border border-border bg-background px-3 py-2.5">
                  <span className="text-sm font-medium">Mülakat dili</span>
                  <Badge>Türkçe</Badge>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button type="submit" className="min-h-11" disabled={!selected || selected === defaultMode}>Tercihleri Kaydet</Button>
                  <Button variant="outline" className="min-h-11" disabled={!selected && !defaultMode} onClick={reset}>
                    <RotateCcw aria-hidden="true" /> Varsayılan Ayarlara Dön
                  </Button>
                </div>
              </form>
            )}
            {notice && <p role="status" className="mt-4 rounded-control bg-success-surface px-3 py-2 text-sm font-medium text-success-foreground">{notice}</p>}
            {!import.meta.env.DEV && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">Desteklenen mülakat dili <Badge>Türkçe</Badge></p>
            )}
          </CardContent>
        </Card>

        <Card className="gap-3">
          <CardHeader>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-primary" /> Gizlilik ve Veri Kullanımı
            </h2>
          </CardHeader>
          <CardContent>
            <ul className="grid list-disc gap-2.5 pl-5 text-sm leading-relaxed text-muted-foreground">
              <li>Geliştirme demosunda kamera ve mikrofon, yalnızca sen etkinleştirdiğinde kullanılır.</li>
              <li>Önizleme cihazında çalışır. Demo ses veya görüntüyü kaydetmez, saklamaz ya da sunucuya göndermez.</li>
              <li>Örnek analizler gerçek mülakat performansını yansıtmaz.</li>
              <li>Örnek profil ve tercih değişiklikleri sayfa yenilendiğinde sıfırlanır.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
