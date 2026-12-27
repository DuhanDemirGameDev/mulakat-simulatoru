import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { routes } from '@/router/routes'

type Kind = 'audio' | 'video'

function mockStream(kind: Kind, deviceId = 'first') {
  let live = true
  const stop = vi.fn(() => { live = false })
  const track = Object.assign(new EventTarget(), { kind, stop, getSettings: () => ({ deviceId }) })
  Object.defineProperty(track, 'readyState', { get: () => live ? 'live' : 'ended' })
  const stream = { getTracks: () => [track] } as unknown as MediaStream
  return { stream, stop, end: () => {
    live = false
    track.dispatchEvent(new Event('ended'))
  } }
}

const getUserMedia = vi.fn<(constraints: MediaStreamConstraints) => Promise<MediaStream>>()
const devices = Object.assign(new EventTarget(), {
  getUserMedia,
  enumerateDevices: vi.fn<() => Promise<MediaDeviceInfo[]>>(),
})
const closeAudio = vi.fn<() => Promise<void>>()
const disconnect = vi.fn()
const originalMedia = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')

beforeEach(() => {
  getUserMedia.mockReset()
  devices.enumerateDevices.mockReset().mockResolvedValue([])
  closeAudio.mockReset().mockResolvedValue()
  disconnect.mockClear()
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: devices })
  vi.stubGlobal('AudioContext', class extends EventTarget {
    state = 'running'
    createMediaStreamSource() { return { connect: vi.fn(), disconnect } }
    createAnalyser() {
      return {
        fftSize: 1024,
        getFloatTimeDomainData(samples: Float32Array) { samples.fill(0.125) },
        disconnect,
      }
    }
    close = closeAudio
  })
})

afterEach(() => {
  if (originalMedia) Object.defineProperty(navigator, 'mediaDevices', originalMedia)
  else Reflect.deleteProperty(navigator, 'mediaDevices')
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return { router, ...render(<StrictMode><RouterProvider router={router} /></StrictMode>) }
}

async function configure(mode: 'camera' | 'audio', withCv = false) {
  const view = open('/mulakat/yeni')
  fireEvent.change(screen.getByRole('combobox', { name: 'Pozisyon' }), { target: { value: 'finans-uzmani' } })
  fireEvent.change(screen.getByLabelText(/İlan başlığı/), { target: { value: 'Finans İlanı' } })
  fireEvent.click(screen.getByRole('radio', {
    name: mode === 'camera' ? 'Kameralı ve sesli mülakat' : 'Yalnızca sesli mülakat',
  }))
  if (withCv) fireEvent.change(screen.getByRole('combobox', { name: 'Özgeçmiş seçimi' }), { target: { value: 'ornek-cv-1' } })
  fireEvent.click(screen.getByRole('button', { name: 'Hazırlığa Geç' }))
  await screen.findByRole('heading', { name: 'Mülakata Hazırlan' })
  return view
}

const startButton = () => screen.getByRole('button', { name: 'Mülakatı Başlat' })
const enableCamera = () => fireEvent.click(screen.getByRole('button', { name: 'Kamerayı Etkinleştir' }))
const enableMic = () => fireEvent.click(screen.getByRole('button', { name: 'Mikrofonu Etkinleştir' }))

test('doğrudan erişim ve üretim cihazlara dokunmadan yapılandırmaya dönüş sunar', () => {
  const { unmount } = open('/mulakat/hazirlik')
  expect(screen.getByText('Geçerli bir mülakat yapılandırması yok.')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Yapılandırmaya Dön' })).toHaveAttribute('href', '/mulakat/yeni')
  expect(screen.queryByRole('button', { name: 'Mikrofonu Etkinleştir' })).not.toBeInTheDocument()
  unmount()

  vi.stubEnv('DEV', false)
  open('/mulakat/hazirlik')
  expect(screen.getByText('Mülakat hazırlığı henüz kullanıma açık değil.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Mülakatı Başlat' })).not.toBeInTheDocument()
  expect(getUserMedia).not.toHaveBeenCalled()
})

test('kamera modu ayarları özetler ve her iki açık cihazla demo rotasına geçer', async () => {
  const camera = mockStream('video')
  const mic = mockStream('audio')
  getUserMedia.mockResolvedValueOnce(camera.stream).mockResolvedValueOnce(mic.stream)
  const { router } = await configure('camera', true)

  expect(screen.getByText('Finans Uzmanı')).toBeInTheDocument()
  expect(screen.getByText('Finans İlanı')).toBeInTheDocument()
  expect(screen.getByText('Türkçe')).toBeInTheDocument()
  expect(screen.getByText('Ornek-Yazilim-Ozgecmisi.pdf')).toBeInTheDocument()
  expect(screen.getByText('Hazırlık')).toHaveAttribute('aria-current', 'step')
  expect(getUserMedia).not.toHaveBeenCalled()
  expect(startButton()).toBeDisabled()

  enableCamera()
  const preview = await screen.findByLabelText('Canlı yerel kamera önizlemesi')
  expect(preview).toHaveProperty('srcObject', camera.stream)
  expect(getUserMedia).toHaveBeenNthCalledWith(1, { audio: false, video: true })
  expect(startButton()).toBeDisabled()

  enableMic()
  expect(await screen.findByRole('meter')).toBeInTheDocument()
  expect(getUserMedia).toHaveBeenNthCalledWith(2, { audio: true, video: false })
  await waitFor(() => expect(screen.getByRole('meter')).toHaveProperty('value', 38))
  expect(startButton()).toBeEnabled()

  fireEvent.click(startButton())
  expect(await screen.findByRole('heading', { name: 'Mülakat Oturumu' })).toBeInTheDocument()
  expect(router.state.location.pathname).toMatch(/^\/mulakat\/oturum\/hazirlik-demo-/)
  expect(mic.stop).toHaveBeenCalledOnce()
  expect(camera.stop).toHaveBeenCalledOnce()
  expect(closeAudio).toHaveBeenCalled()
  expect(disconnect).toHaveBeenCalled()
  expect(preview).toHaveProperty('srcObject', null)
})

test('yalnız sesli mod kamera istemez ve mikrofon bağlantısıyla hazır olur', async () => {
  const mic = mockStream('audio')
  getUserMedia.mockResolvedValue(mic.stream)
  await configure('audio')

  expect(screen.getByText('Yalnızca sesli mod etkin. Kamera ve görsel analiz kullanılmaz.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Kamerayı Etkinleştir' })).not.toBeInTheDocument()
  expect(getUserMedia).not.toHaveBeenCalled()
  enableMic()
  await waitFor(() => expect(startButton()).toBeEnabled())
  expect(getUserMedia).toHaveBeenCalledExactlyOnceWith({ audio: true, video: false })
})

test.each([
  ['NotAllowedError', /Erişim izni verilmedi/],
  ['NotFoundError', /Cihaz bulunamadı/],
  ['NotReadableError', /Cihaz okunamadı/],
  ['OverconstrainedError', /Seçilen cihaz kullanılamıyor/],
  ['AbortError', /Cihaz isteği kesildi/],
  ['UnknownError', /Cihaz etkinleştirilemedi/],
])('%s için mikrofon hatası ilerlemeyi engeller ve elle yeniden deneme sunar', async (name, message) => {
  getUserMedia.mockRejectedValueOnce(new DOMException('technical detail', name))
  await configure('audio')
  enableMic()
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(startButton()).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Mikrofonu Etkinleştir' })).toBeEnabled()
  expect(getUserMedia).toHaveBeenCalledOnce()
})

test('cihaz API yoksa açıklayıcı bir durum gösterilir', async () => {
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })
  await configure('audio')
  enableMic()
  expect(await screen.findByRole('alert')).toHaveTextContent(/Güvenli bir bağlantı/)
  expect(startButton()).toBeDisabled()
})

test('kamera reddedilirse sesliye geçiş ayarları ve aktif mikrofonu korur', async () => {
  const mic = mockStream('audio')
  getUserMedia.mockRejectedValueOnce(new DOMException('', 'NotAllowedError')).mockResolvedValueOnce(mic.stream)
  await configure('camera', true)
  enableCamera()
  expect(await screen.findByRole('alert')).toHaveTextContent(/Erişim izni verilmedi/)
  enableMic()
  await screen.findByRole('meter')
  expect(startButton()).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: 'Yalnızca Sesliye Geç' }))
  expect(startButton()).toBeEnabled()
  expect(mic.stop).not.toHaveBeenCalled()
  expect(screen.getByText('Ornek-Yazilim-Ozgecmisi.pdf')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('link', { name: 'Ayarları Düzenle' }))
  expect(await screen.findByRole('radio', { name: 'Yalnızca sesli mülakat' })).toBeChecked()
  expect(screen.getByRole('combobox', { name: 'Pozisyon' })).toHaveValue('finans-uzmani')
  expect(screen.getByRole('combobox', { name: 'Özgeçmiş seçimi' })).toHaveValue('ornek-cv-1')
  expect(mic.stop).toHaveBeenCalledOnce()
})

test('kamerayı ve mikrofonu durdurup yeniden başlatmak önceki izleri serbest bırakır', async () => {
  const camera = mockStream('video')
  const mic = mockStream('audio')
  const newCamera = mockStream('video')
  const newMic = mockStream('audio')
  getUserMedia.mockResolvedValueOnce(camera.stream).mockResolvedValueOnce(mic.stream)
    .mockResolvedValueOnce(newCamera.stream).mockResolvedValueOnce(newMic.stream)
  const { unmount } = await configure('camera')
  enableCamera()
  await screen.findByLabelText('Canlı yerel kamera önizlemesi')
  enableMic()
  await screen.findByRole('meter')
  fireEvent.click(screen.getByRole('button', { name: 'Kamerayı Durdur' }))
  fireEvent.click(screen.getByRole('button', { name: 'Mikrofonu Durdur' }))
  expect(camera.stop).toHaveBeenCalledOnce()
  expect(mic.stop).toHaveBeenCalledOnce()
  expect(startButton()).toBeDisabled()
  enableCamera()
  await screen.findByLabelText('Canlı yerel kamera önizlemesi')
  enableMic()
  await screen.findByRole('meter')
  expect(startButton()).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: 'Yalnızca Sesliye Geç' }))
  expect(newCamera.stop).toHaveBeenCalledOnce()
  expect(newMic.stop).not.toHaveBeenCalled()
  unmount()
  expect(newMic.stop).toHaveBeenCalledOnce()
})

test('başka cihaz seçilince önceki iz bırakılır, bağlantı kesilince cihaz hazır sayılmaz', async () => {
  const first = mockStream('audio')
  const second = mockStream('audio', 'second')
  devices.enumerateDevices.mockResolvedValue([
    { kind: 'audioinput', deviceId: 'first', label: 'Birinci' },
    { kind: 'audioinput', deviceId: 'second', label: '' },
  ] as MediaDeviceInfo[])
  getUserMedia.mockResolvedValueOnce(first.stream).mockResolvedValueOnce(second.stream)
  await configure('audio')
  enableMic()
  const select = await screen.findByRole('combobox', { name: 'Mikrofon seçimi' })
  expect(select).toHaveValue('first')
  fireEvent.change(select, { target: { value: 'second' } })
  expect(first.stop).toHaveBeenCalledOnce()
  expect(getUserMedia).toHaveBeenLastCalledWith({ audio: { deviceId: { exact: 'second' } }, video: false })
  await waitFor(() => expect(startButton()).toBeEnabled())
  act(() => second.end())
  expect(await screen.findByRole('alert')).toHaveTextContent(/bağlantısı kesildi/)
  expect(startButton()).toBeDisabled()
})

test('iptal edilen veya sayfadan ayrıldıktan sonra dönen izin akışı kapatılır', async () => {
  const first = mockStream('video')
  const second = mockStream('audio')
  let resolveCamera: (stream: MediaStream) => void = () => undefined
  let resolveMic: (stream: MediaStream) => void = () => undefined
  getUserMedia.mockImplementationOnce(() => new Promise((resolve) => { resolveCamera = resolve }))
    .mockImplementationOnce(() => new Promise((resolve) => { resolveMic = resolve }))

  await configure('camera')
  enableCamera()
  fireEvent.click(screen.getByRole('button', { name: 'İsteği İptal Et' }))
  await act(async () => resolveCamera(first.stream))
  expect(first.stop).toHaveBeenCalledOnce()
  expect(screen.queryByLabelText('Canlı yerel kamera önizlemesi')).not.toBeInTheDocument()

  enableMic()
  fireEvent.click(screen.getByRole('link', { name: 'Ayarları Düzenle' }))
  await screen.findByRole('heading', { name: 'Yeni Mülakat' })
  await act(async () => resolveMic(second.stream))
  expect(second.stop).toHaveBeenCalledOnce()
})
