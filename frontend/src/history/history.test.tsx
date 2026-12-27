import { fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'

import { demoInterviews, type CompletedInterview } from '@/dashboard/interviews'
import { getExampleReport } from '@/report/exampleReports'
import { routes } from '@/router/routes'

import { defaultHistoryFilters, filterInterviewHistory, type HistoryFilters } from './historyFilters'

function list(filters: Partial<HistoryFilters> = {}) {
  return filterInterviewHistory(demoInterviews, { ...defaultHistoryFilters, ...filters })
}

function open(path = '/gecmis') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const search = () => screen.getByRole('searchbox', { name: 'Pozisyon veya ilan başlığı' })
const count = () => screen.getByRole('status')
const table = () => screen.getByRole('table', { name: 'Mülakat geçmişi kayıtları' })

afterEach(() => vi.unstubAllEnvs())

test('Türkçe büyük küçük harf, baştaki ve sondaki boşluk ve ilan başlığı aranır', () => {
  expect(list({ search: '   İŞ ANALİSTİ  ' }).map((item) => item.id)).toEqual(['ornek-103'])
  expect(list({ search: 'ÜRÜN UZMANI' }).map((item) => item.id)).toEqual(['ornek-105'])
  const record: CompletedInterview = {
    id: 'test', title: 'Yazılım Geliştirici', jobTitle: 'İş Süreçleri', type: 'Teknik mülakat',
    durationMinutes: 1, status: 'completed', completedOn: '2026-12-20', mode: 'audio-only',
  }
  expect(filterInterviewHistory([record], { ...defaultHistoryFilters, search: '  is\u0327 su\u0308rec\u0327leri ' })).toEqual([record])
})

test('arama, mod ve durum birlikte uygulanır, bilinmeyen mod bir moda atanmaz', () => {
  expect(list({ status: 'in-progress' }).map((item) => item.id)).toEqual(['ornek-107'])
  expect(list({ status: 'in-progress', mode: 'audio-only' })).toEqual([])
  expect(list({ search: 'geliştirici', mode: 'audio-only', status: 'completed' }).map((item) => item.id)).toEqual(['ornek-102'])
  expect(list({ mode: 'camera-audio' }).map((item) => item.id)).toEqual(['ornek-106', 'ornek-104', 'ornek-101'])
})

test('iki tarih sıralamasında da tarihi olmayan kayıt sonda kalır', () => {
  expect(list().map((item) => item.id)).toEqual(['ornek-106', 'ornek-105', 'ornek-104', 'ornek-103', 'ornek-102', 'ornek-101', 'ornek-107'])
  expect(list({ sort: 'oldest' }).map((item) => item.id)).toEqual(['ornek-101', 'ornek-102', 'ornek-103', 'ornek-104', 'ornek-105', 'ornek-106', 'ornek-107'])
})

test('puan sıralaması puansızları sona koyar ve kayıt dizisini değiştirmez', () => {
  const original = demoInterviews.map((item) => item.id)
  expect(list({ sort: 'highest' }).map((item) => item.id)).toEqual(['ornek-106', 'ornek-105', 'ornek-102', 'ornek-104', 'ornek-101', 'ornek-103', 'ornek-107'])
  expect(list({ sort: 'lowest' }).map((item) => item.id)).toEqual(['ornek-101', 'ornek-104', 'ornek-102', 'ornek-105', 'ornek-106', 'ornek-103', 'ornek-107'])
  expect(demoInterviews.map((item) => item.id)).toEqual(original)
})

test('eşit puanlar önce tarihe sonra kimliğe göre sıralanır', () => {
  const record: CompletedInterview = {
    id: 'c', title: 'Yazılım Geliştirici', type: 'Teknik mülakat', durationMinutes: 1,
    status: 'completed', completedOn: '2026-12-20', mode: 'audio-only', contentScore: 0,
  }
  const records = Object.freeze([record, { ...record, id: 'b' }, { ...record, id: 'a', completedOn: '2026-12-19' }])
  expect(filterInterviewHistory(records, { ...defaultHistoryFilters, sort: 'lowest' }).map((item) => item.id)).toEqual(['b', 'c', 'a'])
})

test('geçmiş paylaşılan kayıtları ve ana sayfayla aynı toplamları gösterir', async () => {
  open()
  expect(await screen.findByRole('table', { name: 'Mülakat geçmişi kayıtları' })).toBeInTheDocument()
  expect(within(table()).getAllByRole('row')).toHaveLength(demoInterviews.length + 1)
  const summary = screen.getByLabelText('Tüm geçmişin özeti')
  expect(within(summary).getByText('6')).toBeInTheDocument()
  expect(within(summary).getByText('72,8 / 100')).toBeInTheDocument()
  expect(within(summary).getByText('2 sa 57 dk')).toBeInTheDocument()
  const links = within(table()).getAllByRole('link', { name: /^Raporu İncele/ })
  expect(links).toHaveLength(6)
  for (const link of links) {
    const id = link.getAttribute('href')?.split('/')[2]
    expect(getExampleReport(id ?? '')).not.toBeNull()
  }
  const openRow = within(table()).getByRole('row', { name: /Mobil Uygulama Geliştirici/ })
  expect(openRow).toHaveTextContent('Devam ediyor')
  expect(openRow).toHaveTextContent('Rapor henüz yok')
  expect(within(openRow).queryByRole('link')).not.toBeInTheDocument()
})

test('filtreler sonuç sayısını değiştirir, toplamları değiştirmez ve sıfırlanır', async () => {
  open()
  await screen.findByRole('table', { name: 'Mülakat geçmişi kayıtları' })
  fireEvent.change(search(), { target: { value: ' GELİŞTİRİCİ ' } })
  fireEvent.change(screen.getByRole('combobox', { name: 'Mülakat modu' }), { target: { value: 'audio-only' } })
  fireEvent.change(screen.getByRole('combobox', { name: 'Oturum durumu' }), { target: { value: 'completed' } })
  fireEvent.change(screen.getByRole('combobox', { name: 'Sırala' }), { target: { value: 'lowest' } })
  expect(count()).toHaveTextContent('1 mülakat')
  expect(within(table()).getByText('71 / 100')).toBeInTheDocument()
  expect(within(screen.getByLabelText('Tüm geçmişin özeti')).getByText('72,8 / 100')).toBeInTheDocument()

  fireEvent.change(search(), { target: { value: 'bulunmayan ilan' } })
  expect(count()).toHaveTextContent('0 mülakat')
  expect(screen.getByText('Eşleşen mülakat bulunamadı.')).toBeInTheDocument()
  expect(screen.queryByText('Henüz geçmiş mülakat yok.')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Filtreleri Temizle' }))
  expect(search()).toHaveValue('')
  expect(search()).toHaveFocus()
  expect(screen.getByRole('combobox', { name: 'Mülakat modu' })).toHaveValue('')
  expect(screen.getByRole('combobox', { name: 'Oturum durumu' })).toHaveValue('')
  expect(screen.getByRole('combobox', { name: 'Sırala' })).toHaveValue('newest')
  expect(count()).toHaveTextContent('7 mülakat')
})

test('puansız tamamlanan mülakatın raporu açılır ve geçmişe dönüş sunulur', async () => {
  const router = open()
  const link = await screen.findByRole('link', { name: /^Raporu İncele · İş Analisti/ })
  expect(within(table()).getByRole('row', { name: /İş Analisti/ })).toHaveTextContent('Puan yok')
  fireEvent.click(link)
  expect(await screen.findByRole('heading', { name: 'İş Analisti' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/mulakat/ornek-103/rapor')
  fireEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Mülakat Geçmişi' }))
  expect(await screen.findByRole('table', { name: 'Mülakat geçmişi kayıtları' })).toBeInTheDocument()
})

test('geliştirmede boş geçmiş önizlemesi ilk mülakata yönlendirir', async () => {
  open('/gecmis?durum=yeni')
  expect(await screen.findByText('Henüz geçmiş mülakat yok.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'İlk Mülakatını Başlat' })).toHaveAttribute('href', '/mulakat/yeni')
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
})

test('üretimde örnek geçmiş ve boş kullanıcı görünümü açılmaz', () => {
  vi.stubEnv('DEV', false)
  open('/gecmis?durum=yeni')
  expect(screen.getByText('Mülakat geçmişi henüz kullanıma açık değil.')).toBeInTheDocument()
  expect(screen.queryByText('Henüz geçmiş mülakat yok.')).not.toBeInTheDocument()
  expect(screen.queryByText('Frontend Geliştirici')).not.toBeInTheDocument()
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
})
