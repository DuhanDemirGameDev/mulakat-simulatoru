import { ArrowRight, CircleCheck } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { Link } from 'react-router'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

import { AuthField } from './AuthField'
import { AuthDemoNotice, AuthHeader } from './AuthHeader'
import { emailError, focusFirstError } from './validation'

type Field = 'firstName' | 'lastName' | 'email' | 'password' | 'confirmation'
type Errors = Partial<Record<Field, string>>
const minPasswordLength = 8

export function RegistrationPage() {
  const [errors, setErrors] = useState<Errors>({})
  const [completed, setCompleted] = useState(false)

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!import.meta.env.DEV) return

    const form = event.currentTarget
    const values = new FormData(form)
    const password = String(values.get('password') ?? '')
    const confirmation = String(values.get('confirmation') ?? '')
    const next: Errors = {
      firstName: String(values.get('firstName') ?? '').trim() ? undefined : 'Adınızı girin.',
      lastName: String(values.get('lastName') ?? '').trim() ? undefined : 'Soyadınızı girin.',
      email: emailError(form, values.get('email')),
      password: !password
        ? 'Şifrenizi girin.'
        : password.length < minPasswordLength
          ? `Şifre en az ${minPasswordLength} karakter olmalıdır.`
          : undefined,
      confirmation: !confirmation
        ? 'Şifrenizi tekrar girin.'
        : confirmation !== password
          ? 'Şifreler eşleşmiyor.'
          : undefined,
    }
    setErrors(next)
    const invalid = Object.entries(next).find(([, message]) => message)
    if (invalid) {
      focusFirstError(form, invalid[0])
      return
    }

    form.reset()
    setCompleted(true)
  }

  return (
    <>
      <AuthHeader title="Hesabınızı oluşturun" description="Mülakat pratiğine başlamak için ilk adımı atın." />
      {completed ? (
        <Alert role="status" variant="success" tabIndex={-1} ref={(element) => element?.focus()}>
          <CircleCheck aria-hidden="true" />
          <AlertTitle>Demo tamamlandı</AlertTitle>
          <AlertDescription>Form doğrulandı. Bu denemede hesap oluşturulmadı.</AlertDescription>
        </Alert>
      ) : (
        <>
          <AuthDemoNotice />
          <form aria-label="Kayıt formu" noValidate method="post" onSubmit={submit}>
            <fieldset disabled={!import.meta.env.DEV} className="grid min-w-0 gap-3.5">
              <div className="grid grid-cols-2 gap-3">
                <AuthField id="registration-first-name" name="firstName" label="Ad" autoComplete="given-name" error={errors.firstName} />
                <AuthField id="registration-last-name" name="lastName" label="Soyad" autoComplete="family-name" error={errors.lastName} />
              </div>
              <AuthField id="registration-email" name="email" label="E-posta adresi" type="email" autoComplete="email" error={errors.email} />
              <AuthField id="registration-password" name="password" label="Şifre" type="password" autoComplete="new-password"
                hint={`En az ${minPasswordLength} karakter.`} error={errors.password} />
              <AuthField id="registration-confirmation" name="confirmation" label="Şifre tekrar" type="password" autoComplete="new-password" error={errors.confirmation} />
              <Button type="submit" className="mt-1 min-h-11">Kayıt Ol <ArrowRight aria-hidden="true" /></Button>
            </fieldset>
          </form>
        </>
      )}
      <p className="text-center text-sm text-muted-foreground">
        {completed ? 'Giriş ekranına dönebilirsiniz.' : 'Zaten hesabınız var mı?'}{' '}
        <Link to="/giris" className="rounded-sm font-semibold text-primary-hover hover:underline">Giriş Yap</Link>
      </p>
    </>
  )
}
