import { useEffect, useRef, useState } from 'react'
import type { FaceLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision'

import { initializeFaceLandmarker } from './faceLandmarker'
import { estimateHeadPose, measureFraming, readBlendshapes, smoothHeadPose, type FaceMeasurements, type HeadPose } from './faceMeasurements'
import {
  measurePerformance, measurementWindowMs, rollingPerformanceMs, summarizeWindow,
  type FrameMeasurement, type MeasurementSummary, type PerformanceMeasurements, type PreviewTiming,
} from './measurementWindow'
import { trackVideoFrames } from './trackVideoFrames'

const failureMessages = {
  model: 'Model yüklenemedi. MediaPipe varlıklarını kurup tekrar deneyin.',
  preview: 'Kamera görüntüsü oynatılamadı. Tarayıcı ayarlarını kontrol edip tekrar deneyin.',
  tracking: 'Yüz takibi kesildi. Kamerayı yeniden başlatıp tekrar deneyin.',
}

type TrackingSnapshot = {
  stream: MediaStream
  face: boolean | null
  measurements: FaceMeasurements | null
  performance: PerformanceMeasurements
  summary: MeasurementSummary | null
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
    const x = (point?.x ?? NaN) * width
    const y = (point?.y ?? NaN) * height
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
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
  const [result, setResult] = useState<TrackingSnapshot | null>(null)

  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!stream || !video || !canvas) return
    const context = canvas.getContext('2d')
    const lifetime = new AbortController()
    let landmarker: FaceLandmarker | undefined
    let cancelFrames: (() => void) | undefined
    let refreshTimer: number | undefined
    const disposePreview = () => {
      video.removeEventListener('error', failPreview)
      video.srcObject = null
      if (context) context.clearRect(0, 0, context.canvas.width, context.canvas.height)
    }

    function dispose() {
      if (lifetime.signal.aborted) return
      lifetime.abort()
      cancelFrames?.()
      window.clearInterval(refreshTimer)
      disposePreview()
      landmarker?.close()
      setResult((previous) => previous?.stream === stream ? null : previous)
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
      let windowStart = performance.now()
      let previews: PreviewTiming[] = []
      let frames: FrameMeasurement[] = []
      let latest: FrameMeasurement | undefined
      let smoothed: HeadPose | null = null
      let summary: MeasurementSummary | null = null

      const publish = (now: number) => {
        if (lifetime.signal.aborted) return
        const recent = ({ timeMs }: { timeMs: number }) => timeMs >= now - rollingPerformanceMs
        if (latest && !recent(latest)) {
          latest = undefined
          smoothed = null
          context.clearRect(0, 0, canvas.width, canvas.height)
        }
        if (now - windowStart >= measurementWindowMs) {
          summary = summarizeWindow(windowStart, now, previews, frames)
          windowStart = now
          previews = previews.filter(recent)
          frames = frames.filter(recent)
        }
        setResult({
          stream,
          face: latest ? latest.face !== null : null,
          measurements: latest?.face ? { ...latest.face, pose: smoothed } : null,
          performance: measurePerformance(previews.filter(recent), frames.filter(recent)),
          summary,
        })
      }

      publish(windowStart)
      cancelFrames = trackVideoFrames(video, model, {
        onPreview: (timing) => previews.push(timing),
        onInference: (inference, timing) => {
          const points = inference.faceLandmarks[0] ?? []
          drawLandmarks(context, video, points)
          const face = points.length ? {
            pose: estimateHeadPose(inference.facialTransformationMatrixes?.[0]),
            framing: measureFraming(points),
            blendshapes: readBlendshapes(inference.faceBlendshapes?.[0]?.categories),
          } : null
          const changed = !latest || Boolean(latest.face) !== Boolean(face)
          latest = { ...timing, face }
          smoothed = smoothHeadPose(smoothed, face?.pose ?? null)
          frames.push(latest)
          if (changed) publish(timing.timeMs)
        },
        onError: () => fail('tracking'),
      })
      refreshTimer = window.setInterval(() => publish(performance.now()), 250)
    }).catch(() => fail('model'))

    return dispose
  }, [stream, onFailure])

  const currentResult = result?.stream === stream ? result : null
  return { videoRef, canvasRef, ready: currentResult !== null, snapshot: currentResult }
}
