import { Info } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'

export function AuthHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="grid gap-2">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
    </div>
  )
}

export function AuthDemoNotice() {
  return (
    <Alert className="px-3 py-2.5">
      <Info aria-hidden="true" />
      <AlertDescription>
        {import.meta.env.DEV
          ? 'Geliştirme demosu. Yalnızca örnek bilgiler kullanın.'
          : 'Hesap hizmeti henüz kullanıma açık değil.'}
      </AlertDescription>
    </Alert>
  )
}
