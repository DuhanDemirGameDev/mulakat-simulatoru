import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useMatches } from 'react-router'

import { AccountAvatar } from '@/account/AccountAvatar'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { MobileNavigation } from './MobileNavigation'
import { Sidebar } from './Sidebar'

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const { pathname, key } = useLocation()
  const { title } = useMatches().at(-1)?.handle as { title: string }
  const content = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose

  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    content.current?.focus()
  }, [pathname])

  return (
    <div className="flex min-h-dvh">
      <a href="#page-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-20 focus:rounded-control focus:bg-card focus:p-3">
        Ana içeriğe geç
      </a>
      <aside
        id="desktop-sidebar"
        aria-label="Kenar menüsü"
        className={cn('sticky top-0 hidden h-dvh shrink-0 border-r border-border lg:block', collapsed ? 'w-18' : 'w-64')}
      >
        <Sidebar collapsed={collapsed} />
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex min-h-16 items-center justify-between gap-4 border-b border-border bg-card px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <MobileNavigation key={key} />
            <Button
              variant="ghost"
              className="hidden size-10 shrink-0 p-0 lg:inline-flex"
              aria-controls="desktop-sidebar"
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Kenar menüsünü genişlet' : 'Kenar menüsünü daralt'}
              onClick={() => setCollapsed((value) => !value)}
            >
              <ToggleIcon aria-hidden="true" />
            </Button>
            <p className="text-sm font-semibold">{title}</p>
          </div>
          <AccountAvatar />
        </header>
        <main ref={content} id="page-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
