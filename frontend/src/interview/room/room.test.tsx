import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { routes } from '@/router/routes'

import * as session from '../session'

const getUserMedia = vi.fn<(constraints: MediaStreamConstraints) => Promise<MediaStream>>()
const closeAudio = vi.fn<() => Promise<void>>()
const originalMedia = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal')
const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close')
let now = 1000

function media(kind: 'audio' | 'video') {
  let live = true
  const stop = vi.fn(() => { live = false })
  const track = Object.assign(new EventTarget(), { kind, stop, getSettings: () => ({}) })
  Object.defineProperty(track, 'readyState', { get: () => live ? 'live' : 'ended' })
  return {
    stream: { getTracks: () => [track] } as unknown as MediaStream,
    stop,
    disconnect: () => {
      live = false
      track.dispatchEvent(new Event('ended'))
    },
  }
}

beforeEach(() => {
  now = 1000
  vi.spyOn(session, 'interviewNow').mockImplementation(() => now)
  getUserMedia.mockReset()
  closeAudio.mockReset().mockResolvedValue()
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: Object.assign(new EventTarget(), {
    getUserMedia, enumerateDevices: async () => [],
  }) })
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
  vi.stubGlobal('AudioContext', class extends EventTarget {
    state = 'running'
    close = closeAudio
    createMediaStreamSource() { return { connect: vi.fn(), disconnect: vi.fn() } }
    createAnalyser() { return { fftSize: 1024, getFloatTimeDomainData: vi.fn(), disconnect: vi.fn() } }
  })
})

afterEach(() => {
  if (originalMedia) Object.defineProperty(navigator, 'mediaDevices', originalMedia)
  else Reflect.deleteProperty(navigator, 'mediaDevices')
  if (originalShow) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShow)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose)
  else Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return { router, ...render(<StrictMode><RouterProvider router={router} /></StrictMode>) }
}

const button = (name: string) => screen.getByRole('button', { name })
const roomStart = () => button('Demo Mülakatı Başlat')
const next = () => button('Sonraki Soru')

async function toRoom(camera = false) {
  const view = open('/mulakat/yeni')
  fireEvent.change(screen.getByRole('combobox', { name: 'Pozisyon' }), { target: { value: 'finans-uzmani' } })
  fireEvent.click(screen.getByRole('radio', { name: camera ? 'Kameralı ve sesli mülakat' : 'Yalnızca sesli mülakat' }))
  fireEvent.click(button('Hazırlığa Geç'))
  await screen.findByRole('heading', { name: 'Mülakata Hazırlan' })

  const prepMic = media('audio')
  getUserMedia.mockResolvedValueOnce(prepMic.stream)
  fireEvent.click(button('Mikrofonu Etkinleştir'))
  await screen.findByRole('meter')
  if (camera) {
    const prepCam = media('video')
    getUserMedia.mockResolvedValueOnce(prepCam.stream)
    fireEvent.click(button('Kamerayı Etkinleştir'))
    await screen.findByLabelText('Canlı yerel kamera önizlemesi')
  }
  fireEvent.click(button('Mülakatı Başlat'))
  await screen.findByRole('heading', { name: 'Mülakat Odası' })
  expect(prepMic.stop).toHaveBeenCalledOnce()
  getUserMedia.mockClear()
  return view
}

async function roomMic() {
  const mic = media('audio')
  getUserMedia.mockResolvedValueOnce(mic.stream)
  fireEvent.click(button('Mikrofonu Etkinleştir'))
  await screen.findByRole('meter')
  return mic
}

test('geçersiz oda ve özet adresleri cihaz istemeden kurtarma yolu gösterir', () => {
  const first = open('/mulakat/oturum/yok')
  expect(screen.getByText('Geçerli bir demo oturumu bulunamadı.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Yapılandırmaya Dön' })).toBeInTheDocument()
  first.unmount()
  open('/mulakat/yok/tamamlandi')
  expect(screen.getByText('Bu oturum için geçerli bir özet bulunamadı.')).toBeInTheDocument()
  expect(getUserMedia).not.toHaveBeenCalled()
})

test('üretimde oda ve tamamlanma demosu kapalıdır', () => {
  vi.stubEnv('DEV', false)
  const first = open('/mulakat/oturum/hazirlik-demo-yok')
  expect(screen.getByText('Mülakat odası henüz kullanıma açık değil.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Etkinleştir|Demo Mülakatı Başlat/ })).not.toBeInTheDocument()
  first.unmount()
  open('/mulakat/hazirlik-demo-yok/tamamlandi')
  expect(screen.queryByRole('link', { name: 'Geri Bildirim Raporu' })).not.toBeInTheDocument()
  expect(getUserMedia).not.toHaveBeenCalled()
})

test('sesli oda kendiliğinden cihaz istemez ve saat yalnızca başlatıldığında çalışır', async () => {
  await toRoom()
  expect(getUserMedia).not.toHaveBeenCalled()
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Kamerayı Etkinleştir' })).not.toBeInTheDocument()
  expect(roomStart()).toBeDisabled()
  expect(screen.getByText('0 sn')).toBeInTheDocument()
  await roomMic()
  expect(getUserMedia).toHaveBeenCalledExactlyOnceWith({ audio: true, video: false })

  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  now = 5000
  fireEvent.click(roomStart())
  expect(screen.getByText('0 sn')).toBeInTheDocument()
  now += 3420
  act(() => { vi.advanceTimersByTime(1000) })
  expect(screen.getByText('3 sn')).toBeInTheDocument()
})

test('kamera kopunca ilerleme durur ve yalnız sesli moda geçiş soruyu korur', async () => {
  await toRoom(true)
  const mic = await roomMic()
  expect(roomStart()).toBeDisabled()
  const camera = media('video')
  getUserMedia.mockResolvedValueOnce(camera.stream)
  fireEvent.click(button('Kamerayı Etkinleştir'))
  await screen.findByLabelText('Canlı yerel kamera önizlemesi')
  expect(roomStart()).toBeEnabled()
  fireEvent.click(roomStart())
  now += 500
  fireEvent.click(next())
  expect(screen.getByText('Soru 2 / 5')).toBeInTheDocument()
  act(() => camera.disconnect())
  expect(await screen.findByRole('alert')).toHaveTextContent('Cihaz bağlantısı kesildi.')
  expect(next()).toBeDisabled()
  fireEvent.click(button('Yalnızca Sesliye Geç'))
  expect(next()).toBeEnabled()
  expect(screen.getByText('Soru 2 / 5')).toBeInTheDocument()
  expect(mic.stop).not.toHaveBeenCalled()
})

test('mikrofon hatası başlatmayı engeller ve tekrar deneme çalışır', async () => {
  await toRoom()
  getUserMedia.mockRejectedValueOnce(new DOMException('', 'NotAllowedError'))
  fireEvent.click(button('Mikrofonu Etkinleştir'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Erişim izni verilmedi.')
  expect(roomStart()).toBeDisabled()
  await roomMic()
  expect(roomStart()).toBeEnabled()
})

test('sorular sırayla ilerler, çift tıklama atlamaz ve tam özet rapor yoluna bağlanır', async () => {
  const { router } = await toRoom()
  const id = router.state.location.pathname.split('/').at(-1)
  const mic = await roomMic()
  fireEvent.click(roomStart())
  expect(screen.getByRole('heading', { name: session.demoQuestions[0] })).toBeInTheDocument()
  for (let index = 1; index < session.demoQuestions.length; index++) {
    now += 610
    fireEvent.click(next())
    expect(screen.getByRole('heading', { name: session.demoQuestions[index] })).toBeInTheDocument()
    if (index < session.demoQuestions.length - 1) fireEvent.click(next())
    expect(screen.getByText(`Soru ${index + 1} / 5`)).toBeInTheDocument()
  }
  fireEvent.click(button('Demo Mülakatı Tamamla'))
  expect(screen.queryByRole('heading', { name: 'Mülakatın Tamamlandı!' })).not.toBeInTheDocument()
  now += 2100
  const finish = button('Demo Mülakatı Tamamla')
  fireEvent.click(finish)
  fireEvent.click(finish)
  expect(await screen.findByRole('heading', { name: 'Mülakatın Tamamlandı!' })).toBeInTheDocument()
  expect(screen.getByText('5 / 5')).toBeInTheDocument()
  expect(screen.getByText('4 sn')).toBeInTheDocument()
  expect(mic.stop).toHaveBeenCalledOnce()
  expect(closeAudio).toHaveBeenCalled()
  expect(router.state.location.pathname).toBe(`/mulakat/${id}/tamamlandi`)

  fireEvent.click(screen.getByRole('link', { name: 'Geri Bildirim Raporu' }))
  expect(await screen.findByRole('heading', { name: 'Mülakat Geri Bildirim Raporu' })).toBeInTheDocument()
  expect(await screen.findByText(/yalnızca demo oturumunun bilgileri/)).toBeInTheDocument()
  expect(screen.getByText('5 / 5')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe(`/mulakat/${id}/rapor`)
  await act(() => router.navigate(`/mulakat/oturum/${id}`))
  expect(screen.getByText('Bu demo oturumu sona erdi.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Mikrofonu Etkinleştir' })).not.toBeInTheDocument()
  await act(() => router.navigate('/mulakat/baska/tamamlandi'))
  expect(screen.getByText('Bu oturum için geçerli bir özet bulunamadı.')).toBeInTheDocument()
})

test('erken bitirme iptal edilebilir ve onaylanınca yalnız geçilen adımlar sayılır', async () => {
  await toRoom()
  const mic = await roomMic()
  fireEvent.click(roomStart())
  now += 500
  fireEvent.click(next())
  fireEvent.click(button('Mülakatı Bitir'))
  let dialog = screen.getByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Mülakata Dön' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(mic.stop).not.toHaveBeenCalled()
  fireEvent.click(button('Mülakatı Bitir'))
  dialog = screen.getByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: 'Erken Bitir' }))
  expect(await screen.findByRole('heading', { name: 'Mülakatı Erken Bitirdin' })).toBeInTheDocument()
  expect(screen.getByText('1 / 5')).toBeInTheDocument()
  expect(mic.stop).toHaveBeenCalledOnce()
})

test('oda adresi değiştiğinde mevcut iz ve gecikmeli izin sonucu bırakılır', async () => {
  const { router } = await toRoom(true)
  const mic = await roomMic()
  const late = media('video')
  let resolve: (stream: MediaStream) => void = () => undefined
  getUserMedia.mockImplementationOnce(() => new Promise((resolveStream) => { resolve = resolveStream }))
  fireEvent.click(button('Kamerayı Etkinleştir'))
  await act(() => router.navigate('/mulakat/oturum/baska'))
  expect(screen.getByText('Geçerli bir demo oturumu bulunamadı.')).toBeInTheDocument()
  expect(mic.stop).toHaveBeenCalledOnce()
  await act(async () => resolve(late.stream))
  expect(late.stop).toHaveBeenCalledOnce()
  await waitFor(() => expect(screen.queryByRole('meter')).not.toBeInTheDocument())
})
