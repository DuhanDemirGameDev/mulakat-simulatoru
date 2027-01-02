import { expect, test } from 'vitest'

import { estimateHeadPose, measureFraming, readBlendshapes, smoothHeadPose } from './faceMeasurements'

function poseMatrix(yaw: number, pitch: number, roll: number, scale = 1) {
  const [ay = 0, ax = 0, az = 0] = [yaw, pitch, roll].map((angle) => angle * Math.PI / 180)
  const cy = Math.cos(ay), sy = Math.sin(ay)
  const cx = Math.cos(ax), sx = Math.sin(ax)
  const cz = Math.cos(az), sz = Math.sin(az)
  // Three transformed basis vectors of Rz * Ry * Rx, followed by a nonzero translation.
  return { rows: 4, columns: 4, data: [
    scale * cz * cy, scale * sz * cy, -scale * sy, 0,
    scale * (cz * sy * sx - sz * cx), scale * (sz * sy * sx + cz * cx), scale * cy * sx, 0,
    scale * (cz * sy * cx + sz * sx), scale * (sz * sy * cx - cz * sx), scale * cy * cx, 0,
    4, -2, -36, 1,
  ] }
}

test.each([
  [0, 0, 0], [25, 0, 0], [-25, 0, 0], [0, 21, 0], [0, -21, 0], [0, 0, 18], [0, 0, -18],
  [32, -27, 19], [-40, 35, -22], [90, 20, 0], [-90, -20, 0],
])('sütun sıralı ölçekli poz %s° yaw, %s° pitch ve %s° roll olarak ayrılır', (yaw, pitch, roll) => {
  const measured = estimateHeadPose(poseMatrix(yaw, pitch, roll, 2.4))
  expect(measured?.yaw).toBeCloseTo(yaw, 8)
  expect(measured?.pitch).toBeCloseTo(pitch, 8)
  expect(measured?.roll).toBeCloseTo(roll, 8)
})

test('eksik, NaN, yansıtılmış, kesme bileşenli ve satır sıralı matrisler reddedilir', () => {
  const matrix = poseMatrix(20, 10, 5)
  const invalid = (index: number, value: number) => ({ ...matrix, data: matrix.data.with(index, value) })
  const transposed = { ...matrix, data: matrix.data.map((_, i) => matrix.data[i % 4 * 4 + Math.floor(i / 4)] ?? 0) }
  for (const input of [undefined, { rows: 4, columns: 4 }, { ...matrix, rows: 3 }, { ...matrix, data: [] }, invalid(3, 0.5),
    invalid(7, Infinity), invalid(14, NaN), transposed, poseMatrix(0, 0, 0, 0), poseMatrix(0, 0, 0, -1), invalid(4, 0.2)]) {
    expect(estimateHeadPose(input)).toBeNull()
  }
})

test('yumuşatma kısa açı yolunu izler ve kayıp pozdan sonra yeniden başlar', () => {
  const last = { yaw: 0, pitch: 0, roll: 179 }
  const next = { yaw: 10, pitch: -10, roll: -179 }
  expect(smoothHeadPose(last, next)).toMatchObject({ yaw: 3.5, pitch: -3.5, roll: expect.closeTo(179.7) })
  expect(smoothHeadPose(last, null)).toBeNull()
  expect(smoothHeadPose(null, next)).toEqual(next)
})

const center = [{ x: 0.35, y: 0.35 }, { x: 0.65, y: 0.35 }, { x: 0.5, y: 0.65 }]

test('merkezdeki yüz görünür ve kadraj içindedir', () => {
  expect(measureFraming(center)).toEqual({ inFrame: true, visibilityRatio: 1 })
})

test('kenara değen, kısmen görünen ve tamamen dışarıdaki yüzler ayrılır', () => {
  expect(measureFraming([...center, { x: 0.01, y: 0.5 }])).toEqual({ inFrame: false, visibilityRatio: 1 })
  expect(measureFraming([...center, { x: -0.1, y: 0.5 }])).toEqual({ inFrame: false, visibilityRatio: 0.75 })
  expect(measureFraming(center.map(({ x, y }) => ({ x: x - 1, y })))).toEqual({ inFrame: false, visibilityRatio: 0 })
  expect(measureFraming([...Array.from({ length: 6 }, () => center).flat(), { x: 0.5, y: 0.5 }, { x: -0.1, y: 0.5 }]))
    .toEqual({ inFrame: true, visibilityRatio: 0.95 })
})

test('eksik, bozuk ve dejenere noktalarla görünürlük hesaplanmaz', () => {
  for (const points of [undefined, [], center.slice(0, 2), [...center, null], [...center, { x: NaN, y: 0.5 }], center.map(({ x }) => ({ x, y: 0.5 }))]) {
    expect(measureFraming(points)).toBeNull()
  }
})

test('katsayılar sıra yerine özgün kategori adına göre eşlenir ve aralık dışı değerler atlanır', () => {
  const categories = [
    { categoryName: 'mouthSmileRight', score: 1 }, { categoryName: 'eyeBlinkLeft', score: 0.2 },
    { categoryName: '_neutral', score: 0 }, { categoryName: '', score: 0.4 },
    { categoryName: 'noseSneerLeft', score: NaN }, { categoryName: 'jawOpen', score: 1.2 },
    { categoryName: 'jawRight', score: -0.1 }, { categoryName: 'browInnerUp', score: Infinity },
    null, { categoryName: 'mouthFunnel' },
  ]
  const expected = { mouthSmileRight: 1, eyeBlinkLeft: 0.2, _neutral: 0 }
  expect(Object.fromEntries(readBlendshapes(categories))).toEqual(expected)
  expect(Object.fromEntries(readBlendshapes([...categories].reverse()))).toEqual(expected)
  expect(readBlendshapes(undefined).size).toBe(0)
})
