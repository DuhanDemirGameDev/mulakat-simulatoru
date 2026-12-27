import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'

import { routes } from '@/router/routes'

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const change = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label, { exact: true }), { target: { value } })

afterEach(() => vi.unstubAllEnvs())

test('giriş formu ortak kimliği, alanları ve kayıt bağlantısını gösterir', async () => {
  open('/giris')
  expect(screen.getByRole('heading', { name: 'Tekrar hoş geldiniz' })).toBeInTheDocument()
  expect(screen.getByText('Mülakat Simülatörü')).toBeInTheDocument()
  expect(screen.getByLabelText('E-posta adresi')).toHaveAttribute('autocomplete', 'username')
  expect(screen.getByLabelText('Şifre', { exact: true })).toHaveAttribute('autocomplete', 'current-password')
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Kayıt Ol' }))
  expect(await screen.findByRole('heading', { name: 'Hesabınızı oluşturun' })).toBeInTheDocument()
  expect(screen.getByLabelText('Ad', { exact: true })).toHaveAttribute('autocomplete', 'given-name')
  expect(screen.getByLabelText('Soyad')).toHaveAttribute('autocomplete', 'family-name')
  expect(screen.getByLabelText('Şifre tekrar', { exact: true })).toHaveAttribute('autocomplete', 'new-password')
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Giriş Yap' }))
  expect(await screen.findByRole('heading', { name: 'Tekrar hoş geldiniz' })).toBeInTheDocument()
})

test('giriş zorunlu alanları ve hatalı e-posta biçimini açıklar', () => {
  open('/giris')
  const email = screen.getByLabelText('E-posta adresi')
  const password = screen.getByLabelText('Şifre', { exact: true })
  const submit = screen.getByRole('button', { name: 'Giriş Yap' })

  fireEvent.click(submit)
  expect(email).toHaveAccessibleDescription('E-posta adresinizi girin.')
  expect(password).toHaveAccessibleDescription('Şifrenizi girin.')

  change('E-posta adresi', 'aday@')
  fireEvent.click(submit)
  expect(email).toHaveAccessibleDescription('Geçerli bir e-posta adresi girin.')
})

test('şifre görünürlüğü düğmesi formu göndermez', () => {
  open('/giris')
  const password = screen.getByLabelText('Şifre', { exact: true })
  const toggle = screen.getByRole('button', { name: 'Şifre görünürlüğü' })

  fireEvent.click(toggle)
  expect(password).toHaveAttribute('type', 'text')
  expect(toggle).toHaveAttribute('aria-pressed', 'true')
  expect(password).not.toHaveAttribute('aria-invalid')

  fireEvent.click(toggle)
  expect(password).toHaveAttribute('type', 'password')
  expect(toggle).toHaveAttribute('aria-pressed', 'false')
})

test('geçerli giriş demosu panele gider', async () => {
  const router = open('/giris')
  change('E-posta adresi', 'aday@example.com')
  change('Şifre', 'ornek-sifre')

  fireEvent.click(screen.getByRole('button', { name: 'Giriş Yap' }))

  expect(await screen.findByRole('heading', { name: 'Hoş geldiniz!' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/panel')
})

test('kayıt zorunlu alanları, şifre uzunluğunu ve eşleşmeyi denetler', () => {
  open('/kayit')
  const submit = screen.getByRole('button', { name: 'Kayıt Ol' })
  const confirmation = screen.getByLabelText('Şifre tekrar', { exact: true })

  fireEvent.click(submit)
  expect(screen.getByLabelText('Ad', { exact: true })).toHaveAccessibleDescription('Adınızı girin.')
  expect(screen.getByLabelText('Soyad')).toHaveAccessibleDescription('Soyadınızı girin.')
  expect(screen.getByLabelText('E-posta adresi')).toHaveAccessibleDescription('E-posta adresinizi girin.')
  expect(confirmation).toHaveAccessibleDescription('Şifrenizi tekrar girin.')

  change('Şifre', 'kisa')
  change('Şifre tekrar', 'farkli')
  fireEvent.click(submit)
  expect(screen.getByLabelText('Şifre', { exact: true })).toHaveAccessibleDescription(/Şifre en az 8 karakter olmalıdır/)
  expect(confirmation).toHaveAccessibleDescription('Şifreler eşleşmiyor.')
})

test('kayıt demosu Türkçe adları kabul eder ve girişe dönüş sunar', async () => {
  open('/kayit')
  change('Ad', 'Çağla')
  change('Soyad', 'Işık')
  change('E-posta adresi', 'aday@example.com')
  change('Şifre', 'ornek-sifre')
  change('Şifre tekrar', 'ornek-sifre')

  fireEvent.click(screen.getByRole('button', { name: 'Kayıt Ol' }))

  expect(screen.getByRole('status')).toHaveTextContent('Bu denemede hesap oluşturulmadı.')
  expect(screen.queryByRole('form')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('link', { name: 'Giriş Yap' }))
  expect(await screen.findByRole('heading', { name: 'Tekrar hoş geldiniz' })).toBeInTheDocument()
})

test.each([
  ['/giris', 'Giriş Yap'],
  ['/kayit', 'Kayıt Ol'],
])('%s üretim modunda demo gönderimini kapatır', (path, button) => {
  vi.stubEnv('DEV', false)
  const router = open(path)

  expect(screen.getByRole('button', { name: button })).toBeDisabled()
  expect(screen.getByText('Hesap hizmeti henüz kullanıma açık değil.')).toBeInTheDocument()
  fireEvent.submit(screen.getByRole('form'))
  expect(router.state.location.pathname).toBe(path)
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})
