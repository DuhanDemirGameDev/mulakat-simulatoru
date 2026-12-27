import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import type { Page } from '@/router/pages'

export function PagePlaceholder({ title, description, icon: Icon }: Page) {
  return (
    <Card className="w-full py-6 sm:py-8">
      <CardContent className="grid justify-items-start gap-4 sm:px-8">
        <div className="grid size-12 place-items-center rounded-control bg-primary-light text-primary">
          <Icon aria-hidden="true" className="size-6" />
        </div>
        <div className="grid gap-2">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>
        </div>
        <Badge>Geliştirme aşamasında</Badge>
      </CardContent>
    </Card>
  )
}
