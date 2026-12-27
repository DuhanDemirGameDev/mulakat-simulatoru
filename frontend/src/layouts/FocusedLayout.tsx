import { Outlet, useMatch } from 'react-router'

import { cn } from '@/lib/utils'

export function FocusedLayout() {
  const isRoom = useMatch('/mulakat/oturum/:id')
  return (
    <main className={cn(
      'mx-auto grid min-h-dvh px-4 sm:px-8',
      isRoom ? 'max-w-7xl content-start py-4 sm:py-6' : 'max-w-3xl content-center py-8',
    )}>
      <Outlet />
    </main>
  )
}
