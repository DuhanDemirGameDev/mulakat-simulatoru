import { fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'

import { routes } from '@/router/routes'

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

const main = () => within(screen.getByRole('main'))
const button = (name: string) => main().getByRole('button', { name })
const onNav = (name: string) => fireEvent.click(within(screen.getByRole('navigation', { name: 'Ana gezinme' })).getByRole('link', { name }))
const field = (name: string) => main().getByLabelText(name, { exact: true })
const mode = (name: string) => main().getByRole('radio', { name })

afterEach(() => vi.unstubAllEnvs())

test('profil kimliği, alanları ve salt okunur e-postası gösterilir', () => {
  open('/profil')
  expect(main().getByRole('heading', { name: 'Profilim' })).toBeInTheDocument()
  expect(main().getByText('Geliştirme ortamı · Örnek profil')).toBeInTheDocument()
  expect(main().getByText('ornek.kullanici@example.com')).toBeInTheDocument()
  fireEvent.click(button('Profili Düzenle'))
  expect(field('Ad')).toHaveFocus()
  expect(field('E-posta Adresi')).toHaveAttribute('readonly')
  expect(field('Ad')).toHaveValue('Örnek')
  expect(field('Soyad')).toHaveValue('Kullanıcı')
})

test('zorunlu ad alanları doğrulanır ve iptal kayıtlı değerleri korur', () => {
  open('/profil')
  fireEvent.click(button('Profili Düzenle'))
  fireEvent.change(field('Ad'), { target: { value: '   ' } })
  fireEvent.change(field('Soyad'), { target: { value: '' } })
  fireEvent.click(button('Değişiklikleri Kaydet'))
  expect(field('Ad')).toHaveAccessibleDescription('Adını gir.')
  expect(field('Soyad')).toHaveAccessibleDescription('Soyadını gir.')
  fireEvent.click(button('İptal'))
  expect(button('Profili Düzenle')).toHaveFocus()
  expect(main().getByRole('heading', { name: 'Örnek Kullanıcı' })).toBeInTheDocument()
  expect(main().queryByRole('status')).not.toBeInTheDocument()
})

test('profil Türkçe adları temizler ve kaydedilen kimlik gezinmede korunur', async () => {
  open('/profil')
  fireEvent.click(button('Profili Düzenle'))
  fireEvent.change(field('Ad'), { target: { value: '  ışıl ' } })
  fireEvent.change(field('Soyad'), { target: { value: ' çağlar  ' } })
  fireEvent.change(field('Hedef Pozisyon'), { target: { value: 'finans-uzmani' } })
  fireEvent.click(button('Değişiklikleri Kaydet'))
  expect(button('Profili Düzenle')).toHaveFocus()
  expect(main().getByRole('heading', { name: 'ışıl çağlar' })).toBeInTheDocument()
  expect(main().getByRole('status')).toHaveTextContent('Örnek profil güncellendi.')
  expect(main().getByText('Finans Uzmanı')).toBeInTheDocument()

  onNav('Ayarlar')
  expect(await main().findByRole('heading', { name: 'Ayarlar' })).toBeInTheDocument()
  expect(within(screen.getByRole('banner')).getByText('IÇ')).toBeInTheDocument()
  expect(within(screen.getByRole('complementary')).getByText('ışıl çağlar')).toBeInTheDocument()
  onNav('Profilim')
  expect(await main().findByRole('heading', { name: 'ışıl çağlar' })).toBeInTheDocument()
})

test('tercih kaydedilir, gezinmede korunur ve sıfırlanınca yeni taslak elle mod seçer', async () => {
  open('/ayarlar')
  expect(main().getByRole('heading', { name: 'Mülakat Tercihleri' })).toBeInTheDocument()
  expect(main().getByRole('heading', { name: 'Gizlilik ve Veri Kullanımı' })).toBeInTheDocument()
  expect(main().getByText('Türkçe')).toBeInTheDocument()
  expect(button('Tercihleri Kaydet')).toBeDisabled()
  fireEvent.click(mode('Yalnızca sesli mülakat'))
  fireEvent.click(button('Tercihleri Kaydet'))
  expect(main().getByRole('status')).toHaveTextContent('Mülakat tercihin geçici olarak kaydedildi.')
  onNav('Yeni Mülakat')
  expect(await main().findByRole('radio', { name: 'Yalnızca sesli mülakat' })).toBeChecked()
  fireEvent.click(main().getByRole('link', { name: 'İptal' }))
  onNav('Ayarlar')
  expect(await main().findByRole('radio', { name: 'Yalnızca sesli mülakat' })).toBeChecked()
  fireEvent.click(button('Varsayılan Ayarlara Dön'))
  expect(main().getByRole('status')).toHaveTextContent('Varsayılan ayarlar geri yüklendi.')
  onNav('Yeni Mülakat')
  expect(await main().findByRole('radio', { name: 'Yalnızca sesli mülakat' })).not.toBeChecked()
  expect(mode('Kameralı ve sesli mülakat')).not.toBeChecked()
})

test('tercih değişince mevcut taslak korunur ve cihaz izni istenmez', async () => {
  const getUserMedia = vi.fn()
  const original = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
  try {
    open('/mulakat/yeni')
    fireEvent.change(main().getByRole('combobox', { name: 'Pozisyon' }), { target: { value: 'finans-uzmani' } })
    fireEvent.click(mode('Kameralı ve sesli mülakat'))
    onNav('Ayarlar')
    await main().findByRole('heading', { name: 'Ayarlar' })
    fireEvent.click(mode('Yalnızca sesli mülakat'))
    fireEvent.click(button('Tercihleri Kaydet'))
    onNav('Yeni Mülakat')
    expect(await main().findByRole('radio', { name: 'Kameralı ve sesli mülakat' })).toBeChecked()
    expect(main().getByRole('combobox', { name: 'Pozisyon' })).toHaveValue('finans-uzmani')
    fireEvent.click(main().getByRole('link', { name: 'İptal' }))
    onNav('Yeni Mülakat')
    expect(await main().findByRole('radio', { name: 'Yalnızca sesli mülakat' })).toBeChecked()
    expect(main().getByRole('combobox', { name: 'Pozisyon' })).toHaveValue('')
    expect(getUserMedia).not.toHaveBeenCalled()
  } finally {
    if (original) Object.defineProperty(navigator, 'mediaDevices', original)
    else Reflect.deleteProperty(navigator, 'mediaDevices')
  }
})

test('mevcut taslak açıkça mod seçilmediyse de sonraki kayıt onu değiştirmez', async () => {
  open('/mulakat/yeni')
  onNav('Ayarlar')
  await main().findByRole('heading', { name: 'Ayarlar' })
  fireEvent.click(mode('Kameralı ve sesli mülakat'))
  fireEvent.click(button('Tercihleri Kaydet'))
  onNav('Yeni Mülakat')
  expect(await main().findByRole('radio', { name: 'Kameralı ve sesli mülakat' })).not.toBeChecked()
  expect(mode('Yalnızca sesli mülakat')).not.toBeChecked()
})

test('üretimde örnek kimlik ve düzenleme işlemleri yoktur', async () => {
  vi.stubEnv('DEV', false)
  open('/profil')
  expect(main().getByText('Profil bilgileri henüz kullanıma açık değil.')).toBeInTheDocument()
  expect(screen.queryByText('Örnek Kullanıcı')).not.toBeInTheDocument()
  expect(screen.queryByText('ornek.kullanici@example.com')).not.toBeInTheDocument()
  expect(main().queryByRole('button', { name: 'Profili Düzenle' })).not.toBeInTheDocument()
  onNav('Ayarlar')
  expect(await main().findByText('Tercihleri kaydetmek için hesap hizmeti bağlantısı gerekiyor.')).toBeInTheDocument()
  expect(main().queryByRole('radio')).not.toBeInTheDocument()
  expect(main().queryByRole('button', { name: 'Tercihleri Kaydet' })).not.toBeInTheDocument()
})
