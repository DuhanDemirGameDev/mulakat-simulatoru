import { MessagesSquare } from 'lucide-react'
import { Outlet, useMatch } from 'react-router'

import { AuthVisualPanel } from '@/auth/AuthVisualPanel'
import { Card } from '@/components/ui/card'

export function AuthLayout() {
  const registration = Boolean(useMatch('/kayit'))

  return (
    <div className="grid min-h-dvh lg:grid-cols-[43%_1fr]">
      <AuthVisualPanel registration={registration} />
      <main className="grid min-w-0 content-center justify-items-center px-4 py-6 sm:px-8 sm:py-10">
        <Card className="w-full max-w-md gap-5 px-4 py-6 sm:px-8 sm:py-8">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <span className="grid size-9 shrink-0 place-items-center rounded-control bg-primary text-white">
              <MessagesSquare aria-hidden="true" className="size-[18px]" />
            </span>
            Mülakat Simülatörü
          </div>
          <Outlet />
        </Card>
      </main>
    </div>
  )
}
