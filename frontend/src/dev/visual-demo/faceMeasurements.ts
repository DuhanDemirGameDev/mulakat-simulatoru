import type { Category, Matrix, NormalizedLandmark } from '@mediapipe/tasks-vision'

export const poseThresholdsDeg = { yaw: 12, pitch: 10, roll: 10 } as const
export const framingThresholds = { margin: 0.03, minimumInsideRatio: 0.95 } as const

export type HeadPose = { yaw: number; pitch: number; roll: number }
export type FaceFraming = { visibilityRatio: number; inFrame: boolean }
export type FaceMeasurements = {
  pose: HeadPose | null
  framing: FaceFraming | null
  blendshapes: ReadonlyMap<string, number>
}

type Vector = readonly [number, number, number]
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const degrees = (radians: number) => radians * 180 / Math.PI

export function estimateHeadPose(matrix: Partial<Matrix> | null | undefined): HeadPose | null {
  if (!matrix || matrix.rows !== 4 || matrix.columns !== 4 || matrix.data?.length !== 16) return null
  const m = Array.from(matrix.data)
  if (!m.every(Number.isFinite)) return null
  // MediaPipe packs columns, with translation at indices 12–14.
  const [xx = 0, xy = 0, xz = 0, wx = 0, yx = 0, yy = 0, yz = 0, wy = 0,
    zx = 0, zy = 0, zz = 0, wz = 0, , , , w = 0] = m
  if (Math.abs(wx) > 1e-4 || Math.abs(wy) > 1e-4 || Math.abs(wz) > 1e-4 || Math.abs(w - 1) > 1e-4) return null

  const scaleX = Math.hypot(xx, xy, xz)
  const scaleY = Math.hypot(yx, yy, yz)
  const scaleZ = Math.hypot(zx, zy, zz)
  const scale = Math.max(scaleX, scaleY, scaleZ)
  if (!Number.isFinite(scale) || scale < 1e-8 || Math.min(scaleX, scaleY, scaleZ) / scale < 0.97) return null

  const x: Vector = [xx / scaleX, xy / scaleX, xz / scaleX]
  const y: Vector = [yx / scaleY, yy / scaleY, yz / scaleY]
  const z: Vector = [zx / scaleZ, zy / scaleZ, zz / scaleZ]
  const crossXY: Vector = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  if (Math.max(Math.abs(dot(x, y)), Math.abs(dot(y, z)), Math.abs(dot(z, x))) > 0.03
    || dot(crossXY, z) < 0.97) return null

  // R = Rz(roll) Ry(yaw) Rx(pitch). At gimbal lock use the equivalent solution with roll = 0.
  const cosYaw = Math.hypot(x[0], x[1])
  return {
    yaw: degrees(Math.atan2(-x[2], cosYaw)),
    pitch: degrees(cosYaw > 1e-6 ? Math.atan2(y[2], z[2]) : Math.atan2(-z[1], y[1])),
    roll: cosYaw > 1e-6 ? degrees(Math.atan2(x[1], x[0])) : 0,
  }
}

export function smoothHeadPose(previous: HeadPose | null, current: HeadPose | null): HeadPose | null {
  if (!current || !previous) return current
  const smooth = (from: number, to: number) => {
    const delta = ((to - from + 540) % 360) - 180
    return ((from + 0.35 * delta + 540) % 360) - 180
  }
  return {
    yaw: smooth(previous.yaw, current.yaw),
    pitch: smooth(previous.pitch, current.pitch),
    roll: smooth(previous.roll, current.roll),
  }
}

export function measureFraming(points: readonly (Pick<NormalizedLandmark, 'x' | 'y'> | null)[] | undefined): FaceFraming | null {
  if (!points || points.length < 3) return null
  const { margin, minimumInsideRatio } = framingThresholds
  let visible = 0
  let inside = 0
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity

  for (const point of points) {
    if (!point) return null
    const { x, y } = point
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
    if (x >= 0 && x <= 1 && y >= 0 && y <= 1) visible++
    if (x >= margin && x <= 1 - margin && y >= margin && y <= 1 - margin) inside++
  }
  if (maxX <= minX || maxY <= minY) return null
  return { visibilityRatio: visible / points.length, inFrame: inside / points.length >= minimumInsideRatio }
}

export function readBlendshapes(categories: readonly (Partial<Pick<Category, 'categoryName' | 'score'>> | null)[] | undefined) {
  const scores = new Map<string, number>()
  for (const category of categories ?? []) {
    const { categoryName, score } = category ?? {}
    if (categoryName?.trim() && typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 1 && !scores.has(categoryName)) {
      scores.set(categoryName, score)
    }
  }
  return scores
}
