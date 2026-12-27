import { fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'

import { demoInterviews } from '@/dashboard/interviews'
import type { DemoCompletion } from '@/interview/session'
import { routes } from '@/router/routes'

import { getExampleReport } from './exampleReports'

const seeded = vi.hoisted(() => ({ completion: null as DemoCompletion | null }))

vi.mock('@/interview/InterviewDraftProvider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/interview/InterviewDraftProvider')>()
  return {
    ...actual,
    useInterviewDraft: () => {
      const state = actual.useInterviewDraft()
      return { ...state, completion: seeded.completion ?? state.completion }
    },
  }
})

const reportUrl = (id: string) => `/mulakat/${id}/rapor`
const tab = (name: string) => screen.getByRole('tab', { name })

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return { router, ...render(<RouterProvider router={router} />) }
}

function seedCompletion(reason: DemoCompletion['reason'] = 'completed') {
  seeded.completion = {
    sessionId: 'hazirlik-demo-report',
    configuration: { roleId: 'finans-uzmani', jobTitle: 'Örnek İlan', language: 'tr', mode: 'audio-only', cvId: null },
    reason,
    startedAt: Date.UTC(2026, 11, 26, 12),
    endedAt: Date.UTC(2026, 11, 26, 12, 2, 17),
    elapsedMs: 137000,
    progressedQuestions: reason === 'completed' ? 5 : 1,
    totalQuestions: 5,
  }
  return seeded.completion
}

afterEach(() => {
  seeded.completion = null
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

test('örnek raporlar ana sayfa kayıtlarının kimlik, mod, tarih, süre ve puanını kullanır', () => {
  for (const record of demoInterviews) {
    const report = getExampleReport(record.id)
    if (record.status !== 'completed') {
      expect(report).toBeNull()
      continue
    }
    expect(report?.source).toBe('example')
    expect(report?.session).toMatchObject({
      id: record.id, role: record.title, mode: record.mode,
      endedOn: record.completedOn, elapsedMs: record.durationMinutes * 60000,
    })
    expect(report?.session.progress).toBeUndefined()
    if (record.contentScore === undefined) expect(report?.content.status).toBe('unavailable')
    else expect(report?.content).toMatchObject({ status: 'available', data: { score: record.contentScore } })
    if (record.mode === 'audio-only') expect(report?.visual).toEqual({ status: 'unavailable', reason: 'audio-only' })
  }
  expect(getExampleReport('yok')).toBeNull()
})

test('örnek dağılım sekiz ayrı etikette yüzde 100 eder ve ölçütler 0–100 ölçeğindedir', () => {
  const report = getExampleReport('ornek-106')
  if (report?.visual.status !== 'available' || report.content.status !== 'available') throw new Error('Örnek analiz eksik.')
  const { distribution } = report.visual.data
  expect(new Set(distribution.map((item) => item.label)).size).toBe(8)
  expect(distribution.reduce((sum, item) => sum + item.percent, 0)).toBe(100)
  const criteria = report.content.data.criteria ?? []
  expect(criteria).toHaveLength(4)
  for (const item of [...distribution.map(({ percent }) => percent), ...criteria.map(({ score }) => score)]) {
    expect(item).toBeGreaterThanOrEqual(0)
    expect(item).toBeLessThanOrEqual(100)
  }
  expect(criteria.reduce((sum, item) => sum + item.score, 0) / criteria.length).toBe(report.content.data.score)
})

test('örnek raporda kaynak, oturum bilgileri ve klavyeyle gezilebilir bölümler görünür', async () => {
  open(reportUrl('ornek-106'))
  expect(await screen.findByRole('heading', { name: 'Frontend Geliştirici' })).toBeInTheDocument()
  expect(screen.getByText(/Gerçek mülakat performansınızı yansıtmaz/)).toBeInTheDocument()
  const summary = screen.getByLabelText('Oturum özeti')
  expect(within(summary).getByText('84 / 100')).toBeInTheDocument()
  expect(within(summary).getByText('34 dk')).toBeInTheDocument()
  expect(within(summary).getByText('Bilgi yok')).toBeInTheDocument()

  fireEvent.keyDown(tab('Genel Bakış'), { key: 'ArrowRight' })
  expect(tab('İçerik Analizi')).toHaveFocus()
  expect(tab('İçerik Analizi')).toHaveAttribute('aria-selected', 'true')
  const panel = screen.getByRole('tabpanel', { name: 'İçerik Analizi' })
  expect(tab('İçerik Analizi')).toHaveAttribute('aria-controls', panel.id)
  const question = within(panel).getByText('Karşılaştığınız bir problemi nasıl çözdüğünüzü anlatır mısınız?')
  fireEvent.click(question)
  expect(question.closest('details')).toHaveAttribute('open')

  fireEvent.keyDown(tab('İçerik Analizi'), { key: 'ArrowRight' })
  expect(screen.getByRole('tabpanel', { name: 'Konuşma Analizi' })).toHaveTextContent('132 sözcük/dk')
  expect(screen.getByText('Akustik sinyal')).toBeInTheDocument()

  fireEvent.keyDown(tab('Konuşma Analizi'), { key: 'End' })
  expect(tab('Görsel Analiz')).toHaveFocus()
  expect(screen.getByRole('list', { name: 'İfade dağılımı değerleri' })).toHaveTextContent('%43')
  expect(screen.getByText(/gerçek duygularını/)).toBeInTheDocument()

  fireEvent.keyDown(tab('Görsel Analiz'), { key: 'Home' })
  expect(tab('Genel Bakış')).toHaveFocus()
})

test.each(['ornek-103', 'ornek-105'])('sesli örnek rapor %s görsel değer göstermez', async (id) => {
  open(reportUrl(id))
  expect(await screen.findByText('Yalnızca sesli mülakat')).toBeInTheDocument()
  if (id === 'ornek-103') expect(screen.getByText('Puan yok')).toBeInTheDocument()
  fireEvent.click(tab('Görsel Analiz'))
  expect(screen.getByText(/kamerasız yapıldığı/)).toBeInTheDocument()
  expect(screen.queryByRole('list', { name: 'İfade dağılımı değerleri' })).not.toBeInTheDocument()
})

test.each(['completed', 'ended-early'] as const)('geçici %s oturum özeti sentetik sonuç göstermez', async (reason) => {
  const completion = seedCompletion(reason)
  open(reportUrl(completion.sessionId))
  expect(await screen.findByRole('heading', { name: 'Finans Uzmanı' })).toBeInTheDocument()
  expect(screen.getByText('Örnek İlan')).toBeInTheDocument()
  expect(screen.getByText('2 dk 17 sn')).toBeInTheDocument()
  expect(screen.getByText(reason === 'completed' ? '5 / 5' : '1 / 5')).toBeInTheDocument()
  expect(screen.getByText(reason === 'completed' ? 'Tamamlandı' : 'Erken sonlandırıldı')).toBeInTheDocument()
  expect(screen.getByText('Puan yok')).toBeInTheDocument()
  expect(screen.queryByText(/Örnek Güçlü Yönler/)).not.toBeInTheDocument()
  expect(screen.queryByText(/Gerçek mülakat performansınızı yansıtmaz/)).not.toBeInTheDocument()
  for (const name of ['İçerik Analizi', 'Konuşma Analizi']) {
    fireEvent.click(tab(name))
    expect(screen.getByRole('tabpanel', { name })).toHaveTextContent('Bu demo oturumunda analiz yapılmadı.')
  }
})

test('eşleşmeyen, devam eden veya bellekten silinmiş oturum rapor uydurmaz', async () => {
  for (const id of ['hazirlik-demo-report', 'ornek-107', 'yok']) {
    const view = open(reportUrl(id))
    expect(await screen.findByText('Bu mülakat için rapor bulunamadı.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ana Sayfaya Dön' })).toHaveAttribute('href', '/panel')
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    view.unmount()
  }
})

test('üretimde rapor verisi açılmaz ve cihaz izni istenmez', () => {
  vi.stubEnv('DEV', false)
  const getUserMedia = vi.fn()
  const original = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
  try {
    open(reportUrl('ornek-106'))
    expect(screen.getByText('Mülakat raporu henüz kullanıma açık değil.')).toBeInTheDocument()
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(getUserMedia).not.toHaveBeenCalled()
  } finally {
    if (original) Object.defineProperty(navigator, 'mediaDevices', original)
    else Reflect.deleteProperty(navigator, 'mediaDevices')
  }
})
