import { useEffect, useRef, useState } from 'react'
import type { FaceLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision'

import { initializeFaceLandmarker } from './faceLandmarker'
import { trackVideoFrames } from './trackVideoFrames'

const failureMessages = {
  model: 'Model yüklenemedi. MediaPipe varlıklarını kurup tekrar deneyin.',
  preview: 'Kamera görüntüsü oynatılamadı. Tarayıcı ayarlarını kontrol edip tekrar deneyin.',
  tracking: 'Yüz takibi kesildi. Kamerayı yeniden başlatıp tekrar deneyin.',
}

function drawLandmarks(context: CanvasRenderingContext2D, video: HTMLVideoElement, points: readonly NormalizedLandmark[]) {
  const { videoWidth: width, videoHeight: height } = video
  if (context.canvas.width !== width) context.canvas.width = width
  if (context.canvas.height !== height) context.canvas.height = height
  context.clearRect(0, 0, width, height)
  if (!points.length) return

  const radius = Math.max(1, width / 440)
  context.beginPath()
  for (const point of points) {
    const x = point.x * width
    const y = point.y * height
    context.moveTo(x + radius, y)
    context.arc(x, y, radius, 0, Math.PI * 2)
  }
  context.strokeStyle = '#312e81'
  context.lineWidth = radius
  context.stroke()
  context.fillStyle = '#c7d2fe'
  context.fill()
}

export function useFaceTracking(stream: MediaStream | null, onFailure: (message: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [result, setResult] = useState<{ stream: MediaStream; face: boolean | null } | null>(null)

  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!stream || !video || !canvas) return
    const context = canvas.getContext('2d')
    const lifetime = new AbortController()
    let landmarker: FaceLandmarker | undefined
    let cancelFrames: (() => void) | undefined
    const disposePreview = () => {
      video.removeEventListener('error', failPreview)
      video.srcObject = null
      if (context) context.clearRect(0, 0, context.canvas.width, context.canvas.height)
    }

    function dispose() {
      if (lifetime.signal.aborted) return
      lifetime.abort()
      cancelFrames?.()
      disposePreview()
      landmarker?.close()
    }

    function fail(kind: keyof typeof failureMessages) {
      if (lifetime.signal.aborted) return
      onFailure(failureMessages[kind])
      dispose()
    }

    function failPreview() { fail('preview') }

    if (!context) {
      // Defer the failure so the effect can be cleaned up before it reports.
      queueMicrotask(() => fail('preview'))
      return dispose
    }

    video.addEventListener('error', failPreview)
    video.srcObject = stream
    void video.play().catch(failPreview)

    void initializeFaceLandmarker(lifetime.signal).then((model) => {
      if (lifetime.signal.aborted) {
        model.close()
        return
      }
      landmarker = model
      setResult({ stream, face: null })
      cancelFrames = trackVideoFrames(video, model, (points) => {
        drawLandmarks(context, video, points)
        const face = points.length > 0
        setResult((previous) => previous?.stream === stream && previous.face === face ? previous : { stream, face })
      }, () => fail('tracking'))
    }).catch(() => fail('model'))

    return dispose
  }, [stream, onFailure])

  const currentResult = result?.stream === stream ? result : null
  return { videoRef, canvasRef, ready: currentResult !== null, face: currentResult?.face ?? null }
}
