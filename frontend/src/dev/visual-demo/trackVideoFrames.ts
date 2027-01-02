import type { FaceLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision'

const inferenceIntervalMs = 100

export function trackVideoFrames(
  video: HTMLVideoElement,
  landmarker: FaceLandmarker,
  onLandmarks: (points: readonly NormalizedLandmark[]) => void,
  onError: () => void,
) {
  const useVideoCallback = typeof video.requestVideoFrameCallback === 'function'
    && typeof video.cancelVideoFrameCallback === 'function'
  let callbackId = 0
  let stopped = false
  let lastInference = -Infinity
  let lastMediaTime = -Infinity

  function schedule() {
    callbackId = useVideoCallback
      ? video.requestVideoFrameCallback((now, frame) => processFrame(now, frame.mediaTime))
      : window.requestAnimationFrame((now) => processFrame(now, video.currentTime))
  }

  function processFrame(now: number, mediaTime: number) {
    if (stopped) return
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.videoWidth && video.videoHeight
      && mediaTime !== lastMediaTime && now - lastInference >= inferenceIntervalMs) {
      lastMediaTime = mediaTime
      lastInference = now
      try {
        onLandmarks(landmarker.detectForVideo(video, now).faceLandmarks[0] ?? [])
      } catch {
        onError()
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
