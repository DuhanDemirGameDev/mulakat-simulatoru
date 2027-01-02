import { expect, test } from 'vitest'

import { measurePerformance, summarizeWindow, type FrameMeasurement } from './measurementWindow'

const sample = (timeMs: number, face: FrameMeasurement['face'], durationMs = 8): FrameMeasurement => ({ timeMs, face, durationMs })

test('önizleme, çıkarım sıklığı ve çalışma süresi bağımsız zaman ölçümlerinden hesaplanır', () => {
  expect(measurePerformance([{ timeMs: 50, presentedCount: 7 }, { timeMs: 1050, presentedCount: 37 }], [
    { timeMs: 80, durationMs: 7 }, { timeMs: 360, durationMs: 22 }, { timeMs: 880, durationMs: 10 },
  ])).toEqual({ preview_fps: 30, inference_fps: 2.5, mean_inference_ms: 13 })
})

test('ısınma, sayaç sıfırlanması ve geçersiz süreler sonlu ölçüm üretmez', () => {
  expect(measurePerformance([], [{ timeMs: 0, durationMs: 12 }]))
    .toEqual({ preview_fps: null, inference_fps: null, mean_inference_ms: null })
  expect(measurePerformance([{ timeMs: 0, presentedCount: 8 }, { timeMs: 1000, presentedCount: 3 }], [
    { timeMs: 10, durationMs: NaN }, { timeMs: 110, durationMs: -1 },
  ])).toEqual({ preview_fps: null, inference_fps: null, mean_inference_ms: null })
})

test('pencere sayaçlarının paydaları ayrıdır ve adı eksik katsayı örneği ortalamaya sıfır olarak katılmaz', () => {
  const framed = { framing: { visibilityRatio: 1, inFrame: true }, pose: { yaw: 20, pitch: -7, roll: 179 }, blendshapes: new Map([['eyeBlinkLeft', 0.4], ['mouthSmileRight', 0.8]]) }
  const cropped = { framing: { visibilityRatio: 0.5, inFrame: false }, pose: { yaw: 20, pitch: -7, roll: -179 }, blendshapes: new Map([['eyeBlinkLeft', 0.8]]) }
  const invalid = { framing: null, pose: null, blendshapes: new Map<string, number>() }
  const frames = [sample(99, framed), sample(100, framed, 12), sample(400, null, 10),
    sample(900, invalid, 6), sample(1300, cropped, 12), sample(5100, framed)]
  const summary = summarizeWindow(100, 5100, [{ timeMs: 150, presentedCount: 4 }, { timeMs: 1150, presentedCount: 31 }], frames)

  expect(summary).toEqual({
    window_duration_ms: 5000, analyzed_count: 4, face_detected_count: 3, valid_count: 2, adequately_framed_count: 1,
    face_detection_ratio: 0.75, face_visibility_ratio: 0.75, framing_ratio: 0.5,
    mean_head_pose_deg: { yaw: 20, pitch: -7, roll: 180 }, mean_blendshapes: { eyeBlinkLeft: 0.6, mouthSmileRight: 0.8 },
    preview_fps: 27, inference_fps: 2.5, mean_inference_ms: 10,
  })
  expect(summarizeWindow(5100, 10100, [], frames)).toMatchObject({ analyzed_count: 1, face_detected_count: 1, valid_count: 1 })
})

test('boş pencere ve yüzsüz kareler JSON içinde null kullanır', () => {
  const summary = summarizeWindow(0, 5000, [], [])
  expect(JSON.parse(JSON.stringify(summary))).toEqual({
    window_duration_ms: 5000, analyzed_count: 0, face_detected_count: 0, valid_count: 0, adequately_framed_count: 0,
    face_detection_ratio: null, face_visibility_ratio: null, framing_ratio: null,
    mean_head_pose_deg: { yaw: null, pitch: null, roll: null }, mean_blendshapes: null,
    preview_fps: null, inference_fps: null, mean_inference_ms: null,
  })
  expect(summarizeWindow(0, 5000, [], [sample(500, null), sample(1000, null)])).toMatchObject({
    analyzed_count: 2, face_detected_count: 0, face_detection_ratio: 0, face_visibility_ratio: null, framing_ratio: null,
  })
})
