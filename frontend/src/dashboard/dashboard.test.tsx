import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'

import { routes } from '@/router/routes'

import { demoInterviews, summarizeInterviews } from './interviews'

function open(path = '/panel') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

afterEach(() => vi.unstubAllEnvs())

test('özet tamamlananları sayar, puansız ve yarım kayıtları uygun hesaplardan çıkarır', () => {
  const summary = summarizeInterviews(demoInterviews)

  expect(summary.completedCount).toBe(6)
  expect(summary.averageScore).toBe(72.8)
  expect(summary.practiceMinutes).toBe(177)
  expect(summary.points.map(({ id }) => id)).toEqual([
    'ornek-101', 'ornek-102', 'ornek-104', 'ornek-105', 'ornek-106',
  ])
  expect(summary.recent.map(({ id }) => id)).toEqual([
    'ornek-106', 'ornek-105', 'ornek-104', 'ornek-103', 'ornek-102',
  ])
})

test('puansız kayıt süreye eklenir ve tek gözlem korunur', () => {
  const records = [
    { id: 'a', title: 'A', type: 'Teknik', mode: 'audio-only', status: 'completed', completedOn: '2026-12-01', durationMinutes: 10 },
    { id: 'b', title: 'B', type: 'Teknik', mode: 'audio-only', status: 'completed', completedOn: '2026-12-02', durationMinutes: 20, contentScore: 0 },
  ] as const

  expect(summarizeInterviews(records.slice(0, 1))).toMatchObject({
    completedCount: 1, averageScore: null, practiceMinutes: 10, points: [],
  })
  expect(summarizeInterviews(records)).toMatchObject({
    completedCount: 2, averageScore: 0, practiceMinutes: 30, points: [{ id: 'b', score: 0 }],
  })
})

test('geliştirme paneli örnek veriyi, özeti ve beş son mülakatı gösterir', () => {
  open()
  expect(screen.getByRole('heading', { name: 'Hoş geldiniz!' })).toBeInTheDocument()
  expect(screen.getByText('Örnek veriler')).toBeInTheDocument()
  const stats = screen.getByLabelText('Mülakat özeti')
  expect(within(stats).getByText('6')).toBeInTheDocument()
  expect(within(stats).getByText('72,8 / 100')).toBeInTheDocument()
  expect(within(stats).getByText('2 sa 57 dk')).toBeInTheDocument()
  const rows = within(screen.getByRole('list', { name: 'Son tamamlanan mülakatlar' })).getAllByRole('listitem')
  expect(rows).toHaveLength(5)
  expect(rows[0]).toHaveTextContent('Frontend Geliştirici')
  expect(rows[3]).toHaveTextContent('Puan yok')
  expect(document.getElementById('dashboard-chart-summary')).toHaveTextContent(/4 Aralık.*62.*24 Aralık.*84/u)
})

function expectEmpty() {
  const stats = screen.getByLabelText('Mülakat özeti')
  for (const metric of ['0', '0 dk', 'Puan yok']) {
    expect(within(stats).getByText(metric)).toBeInTheDocument()
  }
  expect(screen.getByText('Henüz içerik puanı yok.')).toBeInTheDocument()
  expect(screen.getByText('Henüz tamamlanan mülakat yok.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'İlk Mülakatı Başlat' })).toHaveAttribute('href', '/mulakat/yeni')
  expect(screen.queryByText('Örnek veriler')).not.toBeInTheDocument()
  expect(screen.queryByText('Frontend Geliştirici')).not.toBeInTheDocument()
}

test('geliştirme sorgu parametresi yeni kullanıcı durumunu açar', () => {
  open('/panel?durum=yeni')
  expectEmpty()
})

test('üretimde örnek kayıtlar sorgu parametresiyle açılamaz', () => {
  vi.stubEnv('DEV', false)
  open('/panel?durum=ornek')
  expectEmpty()
})

test.each([
  ['Yeni Mülakat Başlat', '/mulakat/yeni'],
  ['Özgeçmişlerimi Yönet', '/ozgecmisler'],
  ['Mülakat Geçmişini Gör', '/gecmis'],
  ['Profilimi Düzenle', '/profil'],
  ['Tümünü Gör', '/gecmis'],
  [/Raporu Gör · Frontend Geliştirici/, '/mulakat/ornek-106/rapor'],
])('panel bağlantısı %s doğru rotayı açar', async (name, path) => {
  if (path.endsWith('/rapor')) await import('@/report/DevelopmentReport')
  const router = open()
  await act(async () => { fireEvent.click(screen.getByRole('link', { name })) })
  expect(router.state.location.pathname).toBe(path)
  const heading = path === '/mulakat/yeni' ? 'Yeni Mülakat'
    : path === '/ozgecmisler' ? 'Özgeçmişlerim'
      : path === '/gecmis' ? 'Mülakat Geçmişi'
      : path === '/profil' ? 'Profilim'
        : path.endsWith('/rapor') ? 'Frontend Geliştirici' : null
  if (heading) expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument()
  else expect(await screen.findByText('Geliştirme aşamasında')).toBeInTheDocument()
})
