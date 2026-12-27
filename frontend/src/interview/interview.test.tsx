import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'

import { checkCvFile, maxCvBytes } from '@/cv/files'
import { AccountDemoProvider } from '@/account/AccountDemoProvider'
import { routes } from '@/router/routes'

import { InterviewDraftProvider, useInterviewDraft } from './InterviewDraftProvider'

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const role = () => screen.getByRole('combobox', { name: 'Pozisyon' })
const cv = () => screen.getByRole('combobox', { name: 'Özgeçmiş seçimi' })
const mode = () => screen.getByRole('radio', { name: 'Yalnızca sesli mülakat' })
const chooseOptions = () => {
  fireEvent.change(role(), { target: { value: 'finans-uzmani' } })
  fireEvent.click(mode())
}

function selectFile(file: File) {
  fireEvent.change(screen.getByLabelText('Özgeçmiş dosyası'), { target: { files: [file] } })
}

function simulateDialog() {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false
        this.dispatchEvent(new Event('close'))
      },
    },
  })
}

function removeRecords(count: number) {
  for (let index = 0; index < count; index += 1) {
    const remove = screen.getAllByRole('button', { name: /^Kaldır ·/ })[0]
    if (!remove) throw new Error('Kaldırılacak örnek bulunamadı.')
    fireEvent.click(remove)
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Kaydı Kaldır' }))
  }
}

afterEach(() => {
  vi.unstubAllEnvs()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

test.each([
  ['ornek.PDF', 'application/pdf', 'PDF'],
  ['ornek.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'DOCX'],
  ['ornek.docx', '', 'DOCX'],
])('%s geçerli belge üst verisi döndürür', (name, type, format) => {
  expect(checkCvFile({ name, type, size: maxCvBytes })).toEqual({ metadata: { name, format, size: maxCvBytes } })
})

test.each([
  ['ornek.txt', 'text/plain', 10, /PDF veya DOCX/],
  ['ornek.pdf', 'image/png', 10, /uzantısıyla eşleşmiyor/],
  ['ornek.pdf', 'application/pdf', 0, /Dosya boş/],
  ['ornek.docx', '', maxCvBytes + 1, /en fazla 5 MB/],
])('%s uygun olmayan dosyayı açıklar', (name, type, size, error) => {
  expect(checkCvFile({ name, type, size })).toEqual({ error: expect.stringMatching(error) })
})

test('yerel dosya seçilir ve kayda dönüşmeden temizlenir', () => {
  open('/ozgecmisler')
  expect(screen.getByRole('heading', { name: 'Özgeçmişlerim' })).toBeInTheDocument()
  expect(screen.getAllByText('Örnek kayıt')).toHaveLength(2)
  selectFile(new File(['ornek'], 'yerel.pdf', { type: 'application/pdf' }))
  expect(screen.getByRole('status')).toHaveTextContent('yerel.pdf')
  expect(screen.getByRole('status')).toHaveTextContent('Yerel seçim')
  fireEvent.click(screen.getByRole('button', { name: 'Seçimi Temizle' }))
  expect(screen.queryByText('yerel.pdf')).not.toBeInTheDocument()
  expect(screen.getAllByText('Örnek kayıt')).toHaveLength(2)
  selectFile(new File([], 'bos.pdf', { type: 'application/pdf' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Dosya boş')
})

test('kaldırma onay ister ve tüm örnekler kaldırıldığında boş listeyi gösterir', () => {
  simulateDialog()
  open('/ozgecmisler')
  fireEvent.click(screen.getByRole('button', { name: /Kaldır · Ornek-Yazilim/ }))
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Vazgeç' }))
  expect(screen.getAllByText('Örnek kayıt')).toHaveLength(2)
  removeRecords(2)
  expect(screen.getByText('Henüz özgeçmiş bulunmuyor.')).toBeInTheDocument()
})

test('yapılandırma gerekli alanları, Türkçeyi ve iki mülakat modunu gösterir', () => {
  const router = open('/mulakat/yeni')
  expect(screen.getByRole('heading', { name: 'Yeni Mülakat' })).toBeInTheDocument()
  expect(screen.getByText('Yapılandırma')).toHaveAttribute('aria-current', 'step')
  expect(screen.getAllByText('Türkçe')).toHaveLength(2)
  expect(screen.getByRole('radio', { name: 'Kameralı ve sesli mülakat' })).toBeInTheDocument()
  expect(screen.getByRole('option', { name: 'Finans Uzmanı' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Hazırlığa Geç' }))
  expect(role()).toHaveAccessibleDescription('Bir hedef pozisyon seç.')
  expect(mode()).toHaveAccessibleDescription(/Bir mülakat modu seç/)
  expect(router.state.location.pathname).toBe('/mulakat/yeni')
})

test('özgeçmiş olmadan hazırlığa geçilir ve taslak geri dönüşte korunur', async () => {
  const router = open('/mulakat/yeni')
  chooseOptions()
  expect(cv()).toHaveValue('')
  fireEvent.click(screen.getByRole('button', { name: 'Hazırlığa Geç' }))
  expect(await screen.findByRole('heading', { name: 'Mülakata Hazırlan' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/mulakat/hazirlik')
  await act(() => router.navigate('/mulakat/yeni'))
  expect(await screen.findByRole('heading', { name: 'Yeni Mülakat' })).toBeInTheDocument()
  expect(role()).toHaveValue('finans-uzmani')
  expect(mode()).toBeChecked()
})

test('özgeçmiş seçimi taslağı korur ve hazırlığa geçer', async () => {
  const router = open('/mulakat/yeni')
  chooseOptions()
  fireEvent.change(screen.getByLabelText(/İlan başlığı/), { target: { value: 'Uzman ilanı' } })
  fireEvent.click(screen.getByRole('link', { name: 'Özgeçmişlerimi Yönet' }))
  fireEvent.click(await screen.findByRole('button', { name: /Mülakatta Kullan · Ornek-Yazilim/ }))
  expect(await screen.findByRole('heading', { name: 'Yeni Mülakat' })).toBeInTheDocument()
  expect(cv()).toHaveValue('ornek-cv-1')
  expect(role()).toHaveValue('finans-uzmani')
  expect(mode()).toBeChecked()
  expect(screen.getByLabelText(/İlan başlığı/)).toHaveValue('Uzman ilanı')
  fireEvent.click(screen.getByRole('button', { name: 'Hazırlığa Geç' }))
  expect(await screen.findByRole('heading', { name: 'Mülakata Hazırlan' })).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/mulakat/hazirlik')
})

test('seçili kayıt kaldırılınca rol korunur ve özgeçmiş seçimi temizlenir', async () => {
  simulateDialog()
  open('/mulakat/yeni')
  chooseOptions()
  fireEvent.change(cv(), { target: { value: 'ornek-cv-1' } })
  fireEvent.click(screen.getByRole('link', { name: 'Özgeçmişlerimi Yönet' }))
  await screen.findByText('Mülakat için seçildi')
  removeRecords(1)
  fireEvent.click(screen.getByRole('link', { name: 'Mülakat Yapılandırmasına Geç' }))
  expect(await screen.findByRole('heading', { name: 'Yeni Mülakat' })).toBeInTheDocument()
  expect(cv()).toHaveValue('')
  expect(screen.queryByRole('option', { name: 'Ornek-Yazilim-Ozgecmisi.pdf' })).not.toBeInTheDocument()
  expect(role()).toHaveValue('finans-uzmani')
})

test('hazırlık için onaylanan tipli durum seçili CV kaldırılınca geçersizleşir', () => {
  function Probe() {
    const state = useInterviewDraft()
    return (
      <>
        <button onClick={() => state.updateDraft({ roleId: 'finans-uzmani', mode: 'audio-only' })}>Ayarla</button>
        <button onClick={() => state.selectCv('ornek-cv-1')}>Seç</button>
        <button onClick={() => state.savePreparation()}>Onayla</button>
        <button onClick={() => state.removeCv('ornek-cv-1')}>Kaldır</button>
        <output>{JSON.stringify(state.preparation)}</output>
      </>
    )
  }
  render(<AccountDemoProvider><InterviewDraftProvider><Probe /></InterviewDraftProvider></AccountDemoProvider>)
  for (const name of ['Ayarla', 'Seç', 'Onayla']) fireEvent.click(screen.getByRole('button', { name }))
  expect(screen.getByRole('status')).toHaveTextContent('"cvId":"ornek-cv-1"')
  fireEvent.click(screen.getByRole('button', { name: 'Kaldır' }))
  expect(screen.getByRole('status')).toHaveTextContent('null')
})

test('üretimde örnekler, seçim demosu ve hazırlığa gönderim kapalıdır', async () => {
  vi.stubEnv('DEV', false)
  const router = open('/ozgecmisler')
  expect(screen.getByText('Henüz özgeçmiş bulunmuyor.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Dosya Seç' })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('link', { name: 'Mülakat Yapılandırmasına Geç' }))
  expect(await screen.findByRole('button', { name: 'Hazırlığa Geç' })).toBeDisabled()
  expect(within(cv()).getAllByRole('option')).toHaveLength(1)
  chooseOptions()
  fireEvent.submit(screen.getByRole('form'))
  expect(router.state.location.pathname).toBe('/mulakat/yeni')
})
