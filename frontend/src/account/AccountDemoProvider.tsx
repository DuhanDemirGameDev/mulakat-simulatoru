import { createContext, useContext, useState, type ReactNode } from 'react'

import type { InterviewMode, RoleId } from '@/interview/draft'

export type ProfileFields = { firstName: string; lastName: string; roleId: RoleId | '' }
type DemoProfile = ProfileFields & { email: string }

const demoProfile: DemoProfile | null = import.meta.env.DEV
  ? { firstName: 'Örnek', lastName: 'Kullanıcı', email: 'ornek.kullanici@example.com', roleId: '' }
  : null

type AccountDemo = {
  profile: DemoProfile | null
  defaultMode: InterviewMode | null
  saveProfile: (fields: ProfileFields) => void
  saveDefaultMode: (mode: InterviewMode | null) => void
}

const Context = createContext<AccountDemo | null>(null)

export function AccountDemoProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState(() => import.meta.env.DEV ? demoProfile : null)
  const [defaultMode, setDefaultMode] = useState<InterviewMode | null>(null)

  function saveProfile(fields: ProfileFields) {
    if (import.meta.env.DEV) setProfile((previous) => previous && { ...fields, email: previous.email })
  }

  function saveDefaultMode(mode: InterviewMode | null) {
    if (import.meta.env.DEV) setDefaultMode(mode)
  }

  return <Context value={{ profile, defaultMode, saveProfile, saveDefaultMode }}>{children}</Context>
}

export function useAccountDemo() {
  const account = useContext(Context)
  if (!account) throw new Error('Hesap demo sağlayıcısı bulunamadı.')
  return account
}
