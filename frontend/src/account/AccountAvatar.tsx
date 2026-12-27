import { UserRound } from 'lucide-react'

import { cn } from '@/lib/utils'

import { useAccountDemo } from './AccountDemoProvider'

export function AccountAvatar({ className }: { className?: string }) {
  const { profile } = useAccountDemo()
  const initials = profile
    ? [profile.firstName, profile.lastName].map((name) => Array.from(name)[0]?.toLocaleUpperCase('tr-TR')).join('')
    : null
  return (
    <span aria-hidden="true" data-slot="account-avatar"
      className={cn('grid size-9 shrink-0 place-items-center rounded-full bg-primary-light text-xs font-semibold text-primary-hover', className)}>
      {initials || <UserRound className="size-1/2" />}
    </span>
  )
}
