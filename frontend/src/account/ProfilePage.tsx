import { Pencil, UserRound } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type SubmitEvent } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { roles } from '@/interview/draft'

import { AccountAvatar } from './AccountAvatar'
import { useAccountDemo, type ProfileFields } from './AccountDemoProvider'

function tidyName(value: string) {
  return value.normalize('NFC').trim().replace(/\s+/gu, ' ')
}

export function ProfilePage() {
  const { profile, saveProfile } = useAccountDemo()
  const [editing, setEditing] = useState<ProfileFields | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [notice, setNotice] = useState('')
  const editButton = useRef<HTMLButtonElement>(null)
  const firstName = useRef<HTMLInputElement>(null)
  const lastName = useRef<HTMLInputElement>(null)
  const restoreFocus = useRef(false)
  const isEditing = editing !== null
  const firstError = editing && submitted && !tidyName(editing.firstName)
  const lastError = editing && submitted && !tidyName(editing.lastName)

  useLayoutEffect(() => {
    if (isEditing) firstName.current?.focus()
    else if (restoreFocus.current) {
      restoreFocus.current = false
      editButton.current?.focus()
    }
  }, [isEditing])

  function returnToOverview(message: string) {
    restoreFocus.current = true
    setEditing(null)
    setSubmitted(false)
    setNotice(message)
  }

  function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!import.meta.env.DEV || !editing) return
    const values = { ...editing, firstName: tidyName(editing.firstName), lastName: tidyName(editing.lastName) }
    setSubmitted(true)
    if (!values.firstName || !values.lastName) {
      if (!values.firstName) firstName.current?.focus()
      else lastName.current?.focus()
      return
    }

    saveProfile(values)
    returnToOverview('Örnek profil güncellendi.')
  }

  return (
    <div className="grid gap-5 sm:gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Profilim</h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          Profil bilgilerini ve mülakatlarda çalışmak istediğin hedef pozisyonu gözden geçir.
        </p>
      </div>

      {import.meta.env.DEV && profile ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <Card className="gap-3">
            <CardContent className="grid justify-items-start gap-4">
              <AccountAvatar className="size-16 text-xl" />
              <h2 className="min-w-0 text-xl font-semibold tracking-tight wrap-anywhere">{profile.firstName} {profile.lastName}</h2>
              <Badge variant="info">Geliştirme ortamı · Örnek profil</Badge>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Değişiklikler yalnızca bu oturumun belleğinde tutulur. Sayfayı yenilediğinde örnek profil geri yüklenir.
              </p>
            </CardContent>
          </Card>

          <Card className="gap-4">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <UserRound aria-hidden="true" className="size-5 text-primary" /> Profil Bilgileri
              </h2>
              {!editing && (
                <Button ref={editButton} variant="outline" className="min-h-11" onClick={() => {
                  setEditing({ firstName: profile.firstName, lastName: profile.lastName, roleId: profile.roleId })
                  setNotice('')
                }}>
                  <Pencil aria-hidden="true" /> Profili Düzenle
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {editing ? (
                <form aria-label="Profili düzenle" noValidate method="post" onSubmit={save} className="grid gap-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="grid gap-1.5">
                      <Label htmlFor="profile-first-name">Ad</Label>
                      <Input ref={firstName} id="profile-first-name" required autoComplete="off" className="min-h-11" value={editing.firstName}
                        aria-invalid={firstError || undefined} aria-describedby={firstError ? 'profile-first-error' : undefined}
                        onChange={(event) => setEditing({ ...editing, firstName: event.target.value })} />
                      {firstError && <p id="profile-first-error" className="text-sm text-error-foreground">Adını gir.</p>}
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="profile-last-name">Soyad</Label>
                      <Input ref={lastName} id="profile-last-name" required autoComplete="off" className="min-h-11" value={editing.lastName}
                        aria-invalid={lastError || undefined} aria-describedby={lastError ? 'profile-last-error' : undefined}
                        onChange={(event) => setEditing({ ...editing, lastName: event.target.value })} />
                      {lastError && <p id="profile-last-error" className="text-sm text-error-foreground">Soyadını gir.</p>}
                    </div>
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="profile-email">E-posta Adresi</Label>
                    <Input id="profile-email" type="email" value={profile.email} readOnly aria-describedby="profile-email-note" className="min-h-11 bg-background" />
                    <p id="profile-email-note" className="text-xs text-muted-foreground">Bu örnek e-posta adresi değiştirilemez.</p>
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="profile-role">Hedef Pozisyon</Label>
                    <select id="profile-role" value={editing.roleId}
                      className="min-h-11 w-full rounded-control border border-input bg-card px-3 text-sm"
                      onChange={(event) => {
                        const roleId = roles.find((role) => role.id === event.target.value)?.id ?? ''
                        setEditing({ ...editing, roleId })
                      }}>
                      <option value="">Seçilmedi</option>
                      {roles.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                    <Button type="submit" className="min-h-11">Değişiklikleri Kaydet</Button>
                    <Button variant="outline" className="min-h-11" onClick={() => returnToOverview('')}>İptal</Button>
                  </div>
                </form>
              ) : (
                <dl className="grid gap-4 rounded-control border border-border bg-background p-4 sm:grid-cols-2">
                  {[
                    ['Ad', profile.firstName],
                    ['Soyad', profile.lastName],
                    ['E-posta Adresi', profile.email],
                    ['Hedef Pozisyon', roles.find((role) => role.id === profile.roleId)?.label ?? 'Seçilmedi'],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className="mt-1 text-sm font-medium wrap-anywhere">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {notice && <p role="status" className="mt-4 rounded-control bg-success-surface px-3 py-2 text-sm font-medium text-success-foreground">{notice}</p>}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="max-w-xl">
          <CardHeader>
            <h2 className="text-lg font-semibold">Profil bilgileri henüz kullanıma açık değil.</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">Profilini görüntülemek ve düzenlemek için hesap hizmeti bağlantısı gerekiyor.</p>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}
