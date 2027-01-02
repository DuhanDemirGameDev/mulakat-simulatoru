import type { FaceLandmarker, FaceLandmarkerResult } from '@mediapipe/tasks-vision'

import type { InferenceTiming, PreviewTiming } from './measurementWindow'

const inferenceIntervalMs = 100

export function trackVideoFrames(
  video: HTMLVideoElement,
  landmarker: FaceLandmarker,
  callbacks: {
    onPreview: (timing: PreviewTiming) => void
    onInference: (result: FaceLandmarkerResult, timing: InferenceTiming) => void
    onError: () => void
  },
) {
  const useVideoCallback = typeof video.requestVideoFrameCallback === 'function'
    && typeof video.cancelVideoFrameCallback === 'function'
  let callbackId = 0
  let stopped = false
  let lastInference = -Infinity
  let lastInferredFrame = -Infinity
  let lastPresentedCount = 0

  function schedule() {
    callbackId = useVideoCallback
      ? video.requestVideoFrameCallback((now, frame) => processFrame(now, frame.mediaTime, frame.presentedFrames))
      : window.requestAnimationFrame((now) => {
          const quality = video.getVideoPlaybackQuality?.()
          const count = quality ? quality.totalVideoFrames - quality.droppedVideoFrames : 0
          processFrame(now, video.currentTime, count)
        })
  }

  function processFrame(now: number, mediaTime: number, presentedCount: number) {
    if (stopped) return
    if (presentedCount > lastPresentedCount) {
      lastPresentedCount = presentedCount
      callbacks.onPreview({ timeMs: now, presentedCount })
    }
    const frame = presentedCount > 0 ? presentedCount : mediaTime
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth && video.videoHeight
      && frame !== lastInferredFrame && now - lastInference >= inferenceIntervalMs) {
      lastInferredFrame = frame
      lastInference = now
      try {
        const start = performance.now()
        const result = landmarker.detectForVideo(video, now)
        callbacks.onInference(result, { timeMs: now, durationMs: performance.now() - start })
      } catch {
        callbacks.onError()
        return
      }
    }
    if (!stopped) schedule()
  }

  schedule()
  return () => {
    stopped = true
    if (useVideoCallback) video.cancelVideoFrameCallback(callbackId)
    else window.cancelAnimationFrame(callbackId)
  }
}
