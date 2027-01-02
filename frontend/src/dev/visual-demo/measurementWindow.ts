import type { FaceMeasurements, HeadPose } from './faceMeasurements'

export const measurementWindowMs = 5000
export const rollingPerformanceMs = 2000

export type PreviewTiming = { timeMs: number; presentedCount: number }
export type InferenceTiming = { timeMs: number; durationMs: number }
export type FrameMeasurement = InferenceTiming & { face: FaceMeasurements | null }

const round = (value: number) => Number.isFinite(value) ? Number(value.toFixed(4)) : null
const ratio = (count: number, total: number) => total > 0 ? round(count / total) : null
const mean = (values: readonly number[]) => values.length ? round(values.reduce((sum, value) => sum + value, 0) / values.length) : null

function rate(count: number, firstTime: number, lastTime: number) {
  const elapsed = lastTime - firstTime
  return count > 0 && Number.isFinite(elapsed) && elapsed >= 500 ? round(count * 1000 / elapsed) : null
}

export function measurePerformance(previews: readonly PreviewTiming[], inferences: readonly InferenceTiming[]) {
  const firstPreview = previews[0]
  const lastPreview = previews.at(-1)
  const firstInference = inferences[0]
  const lastInference = inferences.at(-1)
  const durations = inferences.map(({ durationMs }) => durationMs).filter((value) => Number.isFinite(value) && value >= 0)
  return {
    preview_fps: firstPreview && lastPreview
      ? rate(lastPreview.presentedCount - firstPreview.presentedCount, firstPreview.timeMs, lastPreview.timeMs) : null,
    inference_fps: firstInference && lastInference
      ? rate(inferences.length - 1, firstInference.timeMs, lastInference.timeMs) : null,
    mean_inference_ms: durations.length >= 2 ? mean(durations) : null,
  }
}

function circularMean(poses: readonly HeadPose[], axis: keyof HeadPose) {
  let sin = 0, cos = 0
  for (const pose of poses) {
    const radians = pose[axis] * Math.PI / 180
    sin += Math.sin(radians)
    cos += Math.cos(radians)
  }
  return Math.hypot(sin, cos) > poses.length * 1e-6 ? round(Math.atan2(sin, cos) * 180 / Math.PI) : null
}

export function summarizeWindow(startMs: number, endMs: number, previews: readonly PreviewTiming[], frames: readonly FrameMeasurement[]) {
  const inside = ({ timeMs }: { timeMs: number }) => timeMs >= startMs && timeMs < endMs
  const analyzed = frames.filter(inside)
  const faces = analyzed.flatMap(({ face }) => face ? [face] : [])
  const framings = faces.flatMap(({ framing }) => framing ? [framing] : [])
  const framed = framings.filter(({ inFrame }) => inFrame).length
  const poses = faces.flatMap(({ pose }) => pose ? [pose] : [])

  const totals = new Map<string, { sum: number; count: number }>()
  for (const { blendshapes } of faces) {
    for (const [name, score] of blendshapes) {
      const total = totals.get(name) ?? { sum: 0, count: 0 }
      total.sum += score
      total.count++
      totals.set(name, total)
    }
  }

  return {
    window_duration_ms: round(endMs - startMs),
    analyzed_count: analyzed.length,
    face_detected_count: faces.length,
    valid_count: framings.length,
    adequately_framed_count: framed,
    face_detection_ratio: ratio(faces.length, analyzed.length),
    face_visibility_ratio: mean(framings.map(({ visibilityRatio }) => visibilityRatio)),
    framing_ratio: ratio(framed, framings.length),
    mean_head_pose_deg: {
      yaw: circularMean(poses, 'yaw'), pitch: circularMean(poses, 'pitch'), roll: circularMean(poses, 'roll'),
    },
    mean_blendshapes: totals.size ? Object.fromEntries(
      [...totals.keys()].sort().map((name) => {
        const total = totals.get(name)
        return [name, total ? round(total.sum / total.count) : null]
      }),
    ) : null,
    ...measurePerformance(previews.filter(inside), analyzed),
  }
}

export type PerformanceMeasurements = ReturnType<typeof measurePerformance>
export type MeasurementSummary = ReturnType<typeof summarizeWindow>
