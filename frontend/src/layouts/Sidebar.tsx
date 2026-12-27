import { MessagesSquare } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'

import { cn } from '@/lib/utils'
import { appPages } from '@/router/pages'

const groups = ['Genel', 'Hesap'] as const

export function Sidebar({ collapsed = false, closeControl }: {
  collapsed?: boolean
  closeControl?: ReactNode
}) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-card">
      <div className={cn('flex min-h-16 shrink-0 items-center gap-3 border-b border-border px-4', collapsed && 'justify-center px-0')}>
        <span className="grid size-9 shrink-0 place-items-center rounded-control bg-primary text-white">
          <MessagesSquare aria-hidden="true" className="size-5" />
        </span>
        <span className={cn('text-sm font-semibold leading-tight', collapsed && 'sr-only')}>
          3D Mülakat Simülatörü
        </span>
        {closeControl}
      </div>
      <nav aria-label="Ana gezinme" className={cn('min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-5', collapsed && 'px-2')}>
        {groups.map((group) => (
          <div key={group}>
            <p className={cn('mb-2 px-3 text-xs font-semibold text-muted-foreground', collapsed && 'sr-only')}>{group}</p>
            <ul className="space-y-1">
              {appPages.filter((page) => page.group === group).map(({ path, title, icon: Icon }) => (
                <li key={path}>
                  <NavLink
                    to={path}
                    end
                    title={collapsed ? title : undefined}
                    className={({ isActive }) => cn(
                      'mx-1 flex min-h-11 items-center gap-3 rounded-control px-3 text-sm font-medium motion-safe:transition-colors',
                      collapsed && 'justify-center px-0',
                      isActive
                        ? 'bg-primary-light font-semibold text-primary'
                        : 'text-foreground hover:bg-background hover:text-primary-hover',
                    )}
                  >
                    <Icon aria-hidden="true" className="size-[18px] shrink-0" />
                    <span className={collapsed ? 'sr-only' : undefined}>{title}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className={cn('flex min-h-16 shrink-0 items-center gap-3 border-t border-border px-4', collapsed && 'justify-center px-0')}>
        <UserInitials />
        <div className={cn('grid gap-0.5', collapsed && 'sr-only')}>
          <span className="text-sm font-semibold">Örnek Kullanıcı</span>
          <span className="text-xs text-muted-foreground">Geçici profil</span>
        </div>
      </div>
    </div>
  )
}

export function UserInitials() {
  return (
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-light text-xs font-semibold text-primary-hover">
      ÖK
    </span>
  )
}
