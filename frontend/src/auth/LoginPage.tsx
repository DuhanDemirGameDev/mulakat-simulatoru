import { ArrowRight } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'

import { AuthField } from './AuthField'
import { AuthDemoNotice, AuthHeader } from './AuthHeader'
import { emailError, focusFirstError } from './validation'

export function LoginPage() {
  const navigate = useNavigate()
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!import.meta.env.DEV) return

    const form = event.currentTarget
    const values = new FormData(form)
    const next = {
      email: emailError(form, values.get('email')),
      password: values.get('password') ? undefined : 'Şifrenizi girin.',
    }
    setErrors(next)
    if (next.email || next.password) {
      focusFirstError(form, next.email ? 'email' : 'password')
      return
    }

    form.reset()
    void navigate('/panel')
  }

  return (
    <>
      <AuthHeader title="Tekrar hoş geldiniz" description="Mülakat yolculuğunuza devam etmek için giriş yapın." />
      <AuthDemoNotice />
      <form aria-label="Giriş formu" noValidate method="post" onSubmit={submit}>
        <fieldset disabled={!import.meta.env.DEV} className="grid min-w-0 gap-4">
          <AuthField id="login-email" name="email" label="E-posta adresi" type="email" autoComplete="username" error={errors.email} />
          <AuthField id="login-password" name="password" label="Şifre" type="password" autoComplete="current-password" error={errors.password} />
          <Button type="submit" className="mt-1 min-h-11">Giriş Yap <ArrowRight aria-hidden="true" /></Button>
        </fieldset>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        Henüz hesabınız yok mu?{' '}
        <Link to="/kayit" className="rounded-sm font-semibold text-primary-hover hover:underline">Kayıt Ol</Link>
      </p>
    </>
  )
}
