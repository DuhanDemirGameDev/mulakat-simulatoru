import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { expect, test } from 'vitest'

import { routes } from './routes'

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
}

test('kenar menüsü sayfayı açar, etkin bağlantıyı ve üst başlığı günceller', async () => {
  renderRoute('/panel')
  const navigation = screen.getByRole('navigation', { name: 'Ana gezinme' })
  const home = within(navigation).getByRole('link', { name: 'Ana Sayfa' })
  const cv = within(navigation).getByRole('link', { name: 'Özgeçmişlerim' })
  expect(home).toHaveAttribute('aria-current', 'page')

  fireEvent.click(cv)

  expect(await screen.findByRole('heading', { name: 'Özgeçmişlerim' })).toBeInTheDocument()
  expect(within(screen.getByRole('banner')).getByText('Özgeçmişlerim')).toBeInTheDocument()
  expect(cv).toHaveAttribute('aria-current', 'page')
  expect(cv).toHaveClass('bg-primary-light', 'text-primary')
  expect(home).not.toHaveAttribute('aria-current')
})

test('kenar menüsü daraltılır ve bağlantıların erişilebilir adları korunur', () => {
  renderRoute('/panel')
  fireEvent.click(screen.getByRole('button', { name: 'Kenar menüsünü daralt' }))

  const expand = screen.getByRole('button', { name: 'Kenar menüsünü genişlet' })
  expect(expand).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByRole('complementary')).toHaveClass('w-18')
  expect(screen.getByRole('link', { name: 'Yeni Mülakat' })).toBeInTheDocument()

  fireEvent.click(expand)
  expect(screen.getByRole('complementary')).toHaveClass('w-64')
  expect(screen.getByRole('button', { name: 'Kenar menüsünü daralt' })).toHaveAttribute('aria-expanded', 'true')
})

test.each([
  ['/mulakat/oturum/ornek', 'Mülakat Oturumu', 'max-w-7xl'],
  ['/mulakat/ornek/tamamlandi', 'Mülakat Özeti', 'max-w-3xl'],
])('%s için uygun sade yerleşim açılır', (path, heading, layoutWidth) => {
  renderRoute(path)
  expect(screen.getByRole('main')).toHaveClass(layoutWidth)
  expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
  expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
})

test.each([
  ['/mulakat/yeni', 'Yeni Mülakat'],
  ['/gecmis', 'Mülakat Geçmişi'],
  ['/profil', 'Profilim'],
  ['/ayarlar', 'Ayarlar'],
])('%s doğrudan uygulama yerleşiminde açılır', (path, heading) => {
  renderRoute(path)
  expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
  expect(within(screen.getByRole('banner')).getByText(heading)).toBeInTheDocument()
})

test('bilinmeyen rapor adresi uygulama yerleşiminde kurtarma yolu sunar', async () => {
  await import('@/report/DevelopmentReport')
  await act(async () => { renderRoute('/mulakat/ornek/rapor') })
  expect(screen.getByRole('heading', { name: 'Mülakat Geri Bildirim Raporu' })).toBeInTheDocument()
  expect(within(screen.getByRole('banner')).getByText('Mülakat Raporu')).toBeInTheDocument()
  expect(screen.getByText('Bu mülakat için rapor bulunamadı.')).toBeInTheDocument()
})

test('doğrudan hazırlık rotası uygulama yerleşiminde yapılandırmaya dönüş sunar', () => {
  renderRoute('/mulakat/hazirlik')
  expect(screen.getByRole('heading', { name: 'Mülakata Hazırlan' })).toBeInTheDocument()
  expect(within(screen.getByRole('banner')).getByText('Mülakat Hazırlığı')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Yapılandırmaya Dön' })).toHaveAttribute('href', '/mulakat/yeni')
})

test('bilinmeyen rota Türkçe 404 ve ana sayfaya dönüş bağlantısı gösterir', async () => {
  renderRoute('/olmayan-sayfa')
  expect(screen.getByRole('heading', { name: 'Sayfa bulunamadı' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('link', { name: 'Ana sayfaya dön' }))

  expect(await screen.findByRole('heading', { name: 'Hoş geldiniz!' })).toBeInTheDocument()
})
