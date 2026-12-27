import {
  ArrowRight, CheckCircle2, CircleAlert, Info, Mic, Palette, TriangleAlert,
} from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'

const palette = [
  ['primary', 'Ana renk'],
  ['primary-hover', 'Ana renk · üzerine gelme'],
  ['primary-light', 'Açık indigo'],
  ['secondary', 'İkincil'],
  ['accent', 'Vurgu'],
  ['background', 'Arka plan'],
  ['card', 'Kart yüzeyi'],
  ['foreground', 'Ana metin'],
  ['muted-foreground', 'İkincil metin'],
  ['border', 'Kenarlık'],
  ['success', 'Başarı'],
  ['warning', 'Uyarı'],
  ['error', 'Hata'],
  ['info', 'Bilgi'],
] as const

export function DesignSystemPreview() {
  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-8 sm:py-10">
      <header className="relative grid gap-4 overflow-hidden rounded-card bg-foreground px-6 py-8 text-white sm:px-10 sm:py-10">
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-secondary" />
        <p className="flex items-center gap-2 text-sm font-medium text-primary-light">
          <Palette aria-hidden="true" className="size-4" /> 3D Mülakat Simülatörü
        </p>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Tasarım sistemi</h1>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-border">
            Modern Indigo renkleri ve mülakat bileşenlerinin örnek durumları.
          </p>
        </div>
      </header>

      <Card>
        <CardHeader>
          <h2 className="text-lg font-semibold">Renk paleti</h2>
        </CardHeader>
        <CardContent>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-5 text-sm sm:grid-cols-4 lg:grid-cols-7">
            {palette.map(([token, label]) => (
              <li key={token} className="grid content-start gap-2">
                <span aria-hidden="true" className="h-9 rounded-control border border-border" style={{ backgroundColor: `var(--${token})` }} />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="grid min-w-0 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Tipografi</h2>
              <p className="text-sm text-muted-foreground">Inter · Türkçe karakter desteği</p>
            </CardHeader>
            <CardContent className="grid gap-3">
              <p className="text-3xl font-semibold tracking-tight">Mülakat provası</p>
              <p className="text-xl font-semibold">Görüşmeye hazırlık</p>
              <p className="leading-relaxed text-muted-foreground">
                Güçlü yönlerinizi düşünün ve önceki çalışmalarınızdan bir örnek seçin.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Düğmeler</h2>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="flex flex-wrap gap-2">
                <Button>Devam et <ArrowRight aria-hidden="true" /></Button>
                <Button variant="secondary">Örneği göster</Button>
                <Button variant="outline">Vazgeç</Button>
                <Button variant="ghost">Geri dön</Button>
                <Button variant="destructive">Taslağı sil</Button>
              </div>
              <Separator />
              <div className="flex flex-wrap gap-2">
                <Button loading>Kaydediliyor…</Button>
                <Button disabled variant="outline">Başlat</Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Form alanları</h2>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="preview-title">Prova başlığı</Label>
                <Input id="preview-title" placeholder="Örn. Yazılım geliştirici provası" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="preview-email">E-posta</Label>
                <Input id="preview-email" type="email" defaultValue="aday@" aria-invalid="true" aria-describedby="preview-email-error" />
                <p id="preview-email-error" className="text-sm text-error-foreground">Geçerli bir e-posta adresi girin.</p>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="preview-language">Görüşme dili</Label>
                <Input id="preview-language" value="Türkçe" disabled />
              </div>
              <div className="flex items-center gap-3">
                <Checkbox id="preview-check" defaultChecked />
                <Label htmlFor="preview-check">Mikrofonumu kontrol ettim.</Label>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid min-w-0 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Durum etiketleri</h2>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Badge>Taslak</Badge>
              <Badge variant="success"><CheckCircle2 aria-hidden="true" /> Hazır</Badge>
              <Badge variant="warning"><TriangleAlert aria-hidden="true" /> Kontrol gerekli</Badge>
              <Badge variant="error"><CircleAlert aria-hidden="true" /> Bağlantı yok</Badge>
              <Badge variant="info"><Info aria-hidden="true" /> Bilgi</Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Bildirimler</h2>
            </CardHeader>
            <CardContent className="grid gap-3">
              <Alert>
                <Info aria-hidden="true" />
                <AlertTitle>Deneme modu</AlertTitle>
                <AlertDescription>Bu örnekte görüşme kaydı oluşturulmaz.</AlertDescription>
              </Alert>
              <Alert variant="success">
                <CheckCircle2 aria-hidden="true" />
                <AlertTitle>Mikrofon hazır</AlertTitle>
                <AlertDescription>Ses seviyesi kontrolü tamamlandı.</AlertDescription>
              </Alert>
              <Alert variant="warning">
                <TriangleAlert aria-hidden="true" />
                <AlertTitle>Ortam gürültülü</AlertTitle>
                <AlertDescription>Daha sessiz bir ortamda tekrar deneyin.</AlertDescription>
              </Alert>
              <Alert variant="error">
                <CircleAlert aria-hidden="true" />
                <AlertTitle>Mikrofona erişilemiyor</AlertTitle>
                <AlertDescription>Tarayıcının mikrofon iznini kontrol edin.</AlertDescription>
              </Alert>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="text-lg font-semibold">Yükleme durumu</h2>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 rounded-control border border-border bg-background p-4">
                <Mic aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <div className="grid min-w-0 flex-1 gap-2">
                  <p className="text-sm font-medium" role="status">Ses örneği yükleniyor…</p>
                  <Skeleton className="h-2 w-2/3" />
                  <Skeleton className="h-2 w-2/5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  )
}
