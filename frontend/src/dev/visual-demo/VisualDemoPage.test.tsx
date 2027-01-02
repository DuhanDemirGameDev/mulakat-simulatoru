import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { routes } from '@/router/routes'

const sdk = vi.hoisted(() => ({ forVisionTasks: vi.fn(), createFromOptions: vi.fn() }))
vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: { forVisionTasks: sdk.forVisionTasks },
  FaceLandmarker: { createFromOptions: sdk.createFromOptions },
}))

const fileset = { wasmLoaderPath: '/loader.js', wasmBinaryPath: '/runtime.wasm' }
const detectForVideo = vi.fn()
const close = vi.fn()
const model = { detectForVideo, close }
const draw = { clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), arc: vi.fn(), stroke: vi.fn(), fill: vi.fn() }
const getUserMedia = vi.fn<(constraints: MediaStreamConstraints) => Promise<MediaStream>>()
const enumerateDevices = vi.fn<() => Promise<Partial<MediaDeviceInfo>[]>>()
const originalMedia = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
const scheduledFrames = new Map<number, FrameRequestCallback>()

function mockCamera(deviceId = 'front') {
  const track = Object.assign(new EventTarget(), {
    kind: 'video', readyState: 'live', stop: vi.fn(), getSettings: () => ({ deviceId }),
  })
  const stream = { getTracks: () => [track] } as unknown as MediaStream
  return { track, stream }
}

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined
  const promise = new Promise<T>((complete) => { resolve = complete })
  return { resolve, promise }
}

beforeEach(() => {
  vi.clearAllMocks()
  sdk.forVisionTasks.mockReset().mockResolvedValue(fileset)
  sdk.createFromOptions.mockReset().mockResolvedValue(model)
  detectForVideo.mockReset().mockReturnValue({ faceLandmarks: [] })
  getUserMedia.mockReset()
  enumerateDevices.mockReset().mockResolvedValue([])
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true, value: Object.assign(new EventTarget(), { getUserMedia, enumerateDevices }),
  })

  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    return { ...draw, canvas: this } as unknown as CanvasRenderingContext2D
  })
  scheduledFrames.clear()
  let nextFrameId = 0
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    scheduledFrames.set(++nextFrameId, callback)
    return nextFrameId
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => { scheduledFrames.delete(id) })
})

afterEach(() => {
  cleanup()
  if (originalMedia) Object.defineProperty(navigator, 'mediaDevices', originalMedia)
  else Reflect.deleteProperty(navigator, 'mediaDevices')
  if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard)
  else Reflect.deleteProperty(navigator, 'clipboard')
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

async function openDemo() {
  const router = createMemoryRouter(routes, { initialEntries: ['/gorsel-demo'] })
  const view = render(<StrictMode><RouterProvider router={router} /></StrictMode>)
  await screen.findByRole('heading', { name: 'Görsel Analiz Demosu' })
  return { router, ...view }
}

const startCamera = () => fireEvent.click(screen.getByRole('button', { name: 'Kamerayı Başlat' }))
const stopCamera = () => fireEvent.click(screen.getByRole('button', { name: 'Kamerayı Durdur' }))
const modelStatus = () => screen.getByRole('status', { name: 'Model durumu' })
const faceStatus = () => screen.getByRole('status', { name: 'Yüz takibi durumu' })

async function readyVideo() {
  await within(modelStatus()).findByText('Model hazır')
  const video = screen.getByLabelText<HTMLVideoElement>('Canlı kamera önizlemesi')
  for (const [key, value] of Object.entries({ readyState: 2, videoWidth: 640, videoHeight: 480 })) {
    Object.defineProperty(video, key, { value })
  }
  return video
}

function frame(video: HTMLVideoElement, now: number, mediaTime: number) {
  expect(scheduledFrames.size).toBe(1)
  const entry = scheduledFrames.entries().next().value
  if (!entry) throw new Error('No frame callback was scheduled')
  const [id, callback] = entry
  scheduledFrames.delete(id)
  video.currentTime = mediaTime
  act(() => callback(now))
}

test('geliştirme rotası kullanıcı eylemini bekler ve yalnızca kamera ister', async () => {
  const camera = mockCamera()
  const pendingModel = deferred<typeof model>()
  getUserMedia.mockResolvedValue(camera.stream)
  sdk.createFromOptions.mockReturnValue(pendingModel.promise)
  await openDemo()

  expect(getUserMedia).not.toHaveBeenCalled()
  expect(sdk.forVisionTasks).not.toHaveBeenCalled()
  startCamera()
  await within(modelStatus()).findByText('Model yükleniyor…')
  expect(getUserMedia).toHaveBeenCalledExactlyOnceWith({ audio: false, video: true })
  await waitFor(() => expect(sdk.forVisionTasks).toHaveBeenCalledExactlyOnceWith('/mediapipe/wasm'))
  expect(sdk.createFromOptions).toHaveBeenCalledExactlyOnceWith(fileset, {
    baseOptions: { modelAssetPath: '/mediapipe/face_landmarker.task' },
    runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true,
  })
  expect(scheduledFrames.size).toBe(0)
  pendingModel.resolve(model)
  expect(await readyVideo()).toHaveProperty('srcObject', camera.stream)
  expect(scheduledFrames.size).toBe(1)
})

test('taze kareleri sınırlar, gerçek koordinatları çizer ve yüz kaybolunca tuvali temizler', async () => {
  getUserMedia.mockResolvedValue(mockCamera().stream)
  detectForVideo.mockReturnValueOnce({ faceLandmarks: [[{ x: 0.25, y: 0.5 }]] })
  const { container } = await openDemo()
  startCamera()
  const video = await readyVideo()

  frame(video, 10, 0)
  expect(faceStatus()).toHaveTextContent('Yüz algılandı')
  expect(draw.arc).toHaveBeenCalledWith(160, 240, expect.any(Number), 0, Math.PI * 2)
  expect(container.querySelector('canvas')?.parentElement).toBe(video.parentElement)

  const toggle = screen.getByRole('checkbox', { name: 'Yüz noktalarını göster' })
  fireEvent.click(toggle)
  expect(toggle).not.toBeChecked()
  expect(container.querySelector('canvas')).toHaveClass('invisible')
  frame(video, 70, 0.06)
  frame(video, 110, 0)
  expect(detectForVideo).toHaveBeenCalledOnce()

  frame(video, 120, 0.11)
  expect(detectForVideo.mock.calls).toEqual([[video, 10], [video, 120]])
  expect(faceStatus()).toHaveTextContent('Yüz bulunamadı')
  expect(draw.clearRect).toHaveBeenLastCalledWith(0, 0, 640, 480)
  expect(draw.arc).toHaveBeenCalledOnce()
  fireEvent.click(toggle)
  expect(toggle).toBeChecked()
  expect(container.querySelector('canvas')).not.toHaveClass('invisible')
  expect(sdk.createFromOptions).toHaveBeenCalledOnce()
})

test.each([
  ['NotAllowedError', 'Erişim izni verilmedi'],
  ['NotFoundError', 'Cihaz bulunamadı'],
])('%s model yüklemeden kullanıcıya bildirilir', async (name, message) => {
  getUserMedia.mockRejectedValue(new DOMException('', name))
  await openDemo()
  startCamera()
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(sdk.createFromOptions).not.toHaveBeenCalled()
})

test('model yükleme hatasında kamera kapatılır ve tekrar denenebilir', async () => {
  const camera = mockCamera()
  getUserMedia.mockResolvedValueOnce(camera.stream).mockResolvedValueOnce(mockCamera().stream)
  sdk.createFromOptions.mockRejectedValueOnce(new Error('asset load failed'))
  await openDemo()
  startCamera()
  expect(await screen.findByRole('alert')).toHaveTextContent('Model yüklenemedi')
  expect(camera.track.stop).toHaveBeenCalledOnce()
  expect(scheduledFrames.size).toBe(0)
  startCamera()
  await readyVideo()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('çıkarım hatası kamerayı ve modeli kapatır', async () => {
  const camera = mockCamera()
  getUserMedia.mockResolvedValue(camera.stream)
  detectForVideo.mockImplementationOnce(() => { throw new Error('inference failed') })
  await openDemo()
  startCamera()
  const video = await readyVideo()

  frame(video, 10, 0)
  expect(await screen.findByRole('alert')).toHaveTextContent('Yüz takibi kesildi')
  expect(camera.track.stop).toHaveBeenCalledOnce()
  expect(video.srcObject).toBeNull()
  expect(close).toHaveBeenCalledOnce()
  expect(scheduledFrames.size).toBe(0)
})

test('canlı ölçümler yüz kaybında ve kamera yeniden başlatıldığında temizlenir', async () => {
  getUserMedia.mockResolvedValueOnce(mockCamera().stream).mockResolvedValueOnce(mockCamera().stream)
  detectForVideo.mockReturnValueOnce({
    faceLandmarks: [[{ x: 0.31, y: 0.3 }, { x: 0.65, y: 0.32 }, { x: 0.5, y: 0.67 }]],
    facialTransformationMatrixes: [{ rows: 4, columns: 4, data: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2, 0, -40, 1] }],
    faceBlendshapes: [{ categories: [{ categoryName: 'jawOpen', score: 0.36 }] }],
  })
  await openDemo()
  expect(screen.getByRole('button', { name: 'JSON Kopyala' })).toBeDisabled()
  startCamera()
  const video = await readyVideo()
  frame(video, 100, 0.1)
  expect(screen.getByText('Karşıya dönük')).toBeVisible()
  expect(screen.getByText('Yüz kadraj içinde')).toBeVisible()
  expect(screen.getByLabelText('Yüz görünürlük oranı')).toHaveTextContent('%100')
  expect(screen.getByRole('meter', { name: 'jawOpen' })).toBeVisible()

  frame(video, 200, 0.2)
  expect(faceStatus()).toHaveTextContent('Yüz bulunamadı')
  expect(screen.getByLabelText('Yatay dönüş (Yaw) açısı')).toHaveTextContent('—')
  expect(screen.getByLabelText('Yüz görünürlük oranı')).toHaveTextContent('—')
  expect(screen.queryByRole('meter', { name: 'jawOpen' })).not.toBeInTheDocument()

  stopCamera()
  startCamera()
  await readyVideo()
  expect(faceStatus()).toHaveTextContent('Kare bekleniyor')
  expect(screen.getByLabelText('Yatay dönüş (Yaw) açısı')).toHaveTextContent('—')
  expect(screen.getByRole('button', { name: 'JSON Kopyala' })).toBeDisabled()
})

test('beş saniyelik JSON yalnızca istekle kopyalanır ve durdurmada temizlenir', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] })
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  getUserMedia.mockResolvedValueOnce(mockCamera().stream).mockResolvedValueOnce(mockCamera().stream)
  await openDemo()
  startCamera()
  const video = await readyVideo()
  frame(video, 100, 0.1)
  frame(video, 600, 0.6)
  const copyButton = screen.getByRole('button', { name: 'JSON Kopyala' })
  expect(copyButton).toBeDisabled()
  await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
  expect(copyButton).toBeEnabled()
  expect(writeText).not.toHaveBeenCalled()
  fireEvent.click(copyButton)
  expect(await screen.findByText('JSON panoya kopyalandı.')).toBeVisible()
  const [code] = writeText.mock.calls.at(0) ?? []
  expect(screen.getByLabelText('JSON ölçüm özeti').textContent).toBe(code)
  expect(JSON.parse(code ?? '{}')).toMatchObject({ window_duration_ms: 5000, analyzed_count: 2, valid_count: 0, face_visibility_ratio: null })

  writeText.mockRejectedValueOnce(new Error('clipboard denied'))
  fireEvent.click(copyButton)
  expect(await screen.findByText(/Panoya kopyalanamadı/)).toBeVisible()

  stopCamera()
  expect(screen.queryByLabelText('JSON ölçüm özeti')).not.toBeInTheDocument()
  startCamera()
  await readyVideo()
  await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
  const next = screen.getByLabelText('JSON ölçüm özeti').textContent
  expect(JSON.parse(next ?? '{}')).toMatchObject({ analyzed_count: 0, face_detection_ratio: null })
})

test('durdurma ve gezinme kamerayı, bekleyen kareyi ve modeli kapatır', async () => {
  const first = mockCamera()
  const second = mockCamera()
  getUserMedia.mockResolvedValueOnce(first.stream).mockResolvedValueOnce(second.stream)
  const { router } = await openDemo()
  startCamera()
  const firstVideo = await readyVideo()
  stopCamera()
  expect(first.track.stop).toHaveBeenCalledOnce()
  expect(firstVideo.srcObject).toBeNull()
  expect(close).toHaveBeenCalledOnce()
  expect(scheduledFrames.size).toBe(0)

  startCamera()
  const secondVideo = await readyVideo()
  await act(async () => { await router.navigate('/olmayan-sayfa') })
  expect(second.track.stop).toHaveBeenCalledOnce()
  expect(secondVideo.srcObject).toBeNull()
  expect(close).toHaveBeenCalledTimes(2)
  expect(scheduledFrames.size).toBe(0)
})

test('geç dönen kamera ve model kaynakları yeni oturumu etkilemeden kapatılır', async () => {
  const pendingCamera = deferred<MediaStream>()
  const pendingModel = deferred<typeof model>()
  const first = mockCamera()
  const second = mockCamera()
  const third = mockCamera()
  getUserMedia.mockReturnValueOnce(pendingCamera.promise).mockResolvedValueOnce(second.stream).mockResolvedValueOnce(third.stream)
  sdk.createFromOptions.mockReturnValueOnce(pendingModel.promise)
  await openDemo()

  startCamera()
  stopCamera()
  startCamera()
  await waitFor(() => expect(sdk.createFromOptions).toHaveBeenCalledOnce())
  await act(async () => pendingCamera.resolve(first.stream))
  expect(first.track.stop).toHaveBeenCalledOnce()

  stopCamera()
  expect(second.track.stop).toHaveBeenCalledOnce()
  startCamera()
  expect(sdk.createFromOptions).toHaveBeenCalledOnce()
  const abandonedClose = vi.fn()
  pendingModel.resolve({ detectForVideo, close: abandonedClose })
  expect(await readyVideo()).toHaveProperty('srcObject', third.stream)
  expect(abandonedClose).toHaveBeenCalledOnce()
  expect(sdk.createFromOptions).toHaveBeenCalledTimes(2)
  expect(scheduledFrames.size).toBe(1)
})

test('kamera seçimi kaynağı değiştirir ve bağlantı kesilince takibi kapatır', async () => {
  const front = mockCamera()
  const rear = mockCamera('rear')
  enumerateDevices.mockResolvedValue([
    { kind: 'videoinput', deviceId: 'front', label: 'Ön kamera' },
    { kind: 'videoinput', deviceId: 'rear', label: 'Arka kamera' },
  ])
  getUserMedia.mockResolvedValueOnce(front.stream).mockResolvedValueOnce(rear.stream)
  await openDemo()
  startCamera()
  await readyVideo()
  fireEvent.change(await screen.findByRole('combobox', { name: 'Kamera seçimi' }), { target: { value: 'rear' } })
  expect(await readyVideo()).toHaveProperty('srcObject', rear.stream)
  expect(getUserMedia).toHaveBeenLastCalledWith({ audio: false, video: { deviceId: { exact: 'rear' } } })
  expect(front.track.stop).toHaveBeenCalledOnce()

  act(() => { rear.track.dispatchEvent(new Event('ended')) })
  expect(await screen.findByRole('alert')).toHaveTextContent('Cihaz bağlantısı kesildi')
  expect(rear.track.stop).toHaveBeenCalledOnce()
  expect(close).toHaveBeenCalledTimes(2)
  expect(scheduledFrames.size).toBe(0)
})

test('üretim rotaları görsel demoyu 404 sayfasına yönlendirir', async () => {
  vi.stubEnv('DEV', false)
  vi.resetModules()
  const { routes: productionRoutes } = await import('@/router/routes')
  expect(matchRoutes(productionRoutes, '/gorsel-demo')?.at(-1)?.route.path).toBe('*')
})
