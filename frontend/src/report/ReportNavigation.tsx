import { ArrowLeft, ArrowRight, History } from 'lucide-react'
import { Link } from 'react-router'

import { Card, CardContent, CardHeader } from '@/components/ui/card'

export function ReportUnavailable({ development }: { development: boolean }) {
  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <h2 className="text-lg font-semibold">{development ? 'Bu mülakat için rapor bulunamadı.' : 'Mülakat raporu henüz kullanıma açık değil.'}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {development
            ? 'Oturum özeti yenileme sonrasında kaybolabilir. Ana sayfadan bir örnek rapor açabilir veya yeni mülakat başlatabilirsin.'
            : 'Raporlar, oturum ve analiz hizmetleri bağlandığında erişime açılacak.'}
        </p>
      </CardHeader>
      <CardContent><ReportActions /></CardContent>
    </Card>
  )
}

export function ReportActions() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link to="/panel" className="inline-flex min-h-11 items-center gap-2 rounded-control border border-input bg-card px-3 py-2 text-sm font-semibold hover:bg-background">
        <ArrowLeft aria-hidden="true" className="size-4 shrink-0" /> Ana Sayfaya Dön
      </Link>
      <Link to="/gecmis" className="inline-flex min-h-11 items-center gap-2 rounded-control border border-input bg-card px-3 py-2 text-sm font-semibold hover:bg-background">
        <History aria-hidden="true" className="size-4 shrink-0" /> Mülakat Geçmişi
      </Link>
      <Link to="/mulakat/yeni" className="inline-flex min-h-11 items-center gap-2 rounded-control bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary-hover">
        Yeni Mülakat Başlat <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
      </Link>
    </div>
  )
}
