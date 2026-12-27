import type { InterviewMode } from '@/interview/draft'

type InterviewDetails = {
  id: string
  title: string
  jobTitle?: string
  type: string
  durationMinutes: number
}

export type CompletedInterview = InterviewDetails & {
  status: 'completed'
  completedOn: string
  mode: InterviewMode
  contentScore?: number
}

export type InterviewRecord = CompletedInterview | (InterviewDetails & {
  status: 'in-progress'
})

export const demoInterviews: readonly InterviewRecord[] = [
  { id: 'ornek-104', title: 'Veri Analisti', type: 'Teknik mülakat', mode: 'camera-audio', status: 'completed', completedOn: '2026-12-17', durationMinutes: 32, contentScore: 68 },
  { id: 'ornek-101', title: 'Yazılım Geliştirici', type: 'Teknik mülakat', mode: 'camera-audio', status: 'completed', completedOn: '2026-12-04', durationMinutes: 24, contentScore: 62 },
  { id: 'ornek-106', title: 'Frontend Geliştirici', type: 'Teknik mülakat', mode: 'camera-audio', status: 'completed', completedOn: '2026-12-24', durationMinutes: 34, contentScore: 84 },
  { id: 'ornek-107', title: 'Mobil Uygulama Geliştirici', type: 'Teknik mülakat', status: 'in-progress', durationMinutes: 12 },
  { id: 'ornek-103', title: 'İş Analisti', type: 'Davranışsal mülakat', mode: 'audio-only', status: 'completed', completedOn: '2026-12-13', durationMinutes: 27 },
  { id: 'ornek-105', title: 'Ürün Uzmanı', type: 'Davranışsal mülakat', mode: 'audio-only', status: 'completed', completedOn: '2026-12-21', durationMinutes: 29, contentScore: 79 },
  { id: 'ornek-102', title: 'Yazılım Geliştirici', type: 'Davranışsal mülakat', mode: 'audio-only', status: 'completed', completedOn: '2026-12-09', durationMinutes: 31, contentScore: 71 },
]

export type ScorePoint = {
  id: string
  title: string
  completedOn: string
  score: number
}

export function summarizeInterviews(records: readonly InterviewRecord[]) {
  const completed = records.filter((record) => record.status === 'completed')
    .sort((first, second) => second.completedOn.localeCompare(first.completedOn))
  const points = completed.flatMap<ScorePoint>(({ id, title, completedOn, contentScore }) =>
    contentScore === undefined ? [] : [{ id, title, completedOn, score: contentScore }],
  ).reverse()
  const scoreSum = points.reduce((sum, point) => sum + point.score, 0)

  return {
    completedCount: completed.length,
    averageScore: points.length ? scoreSum / points.length : null,
    practiceMinutes: completed.reduce((sum, record) => sum + record.durationMinutes, 0),
    points,
    recent: completed.slice(0, 5),
  }
}

const shortDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const scoreFormat = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })

export function formatDate(value: string, short = false) {
  return (short ? shortDate : fullDate).format(new Date(value))
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  return hours ? `${hours} sa${remainder ? ` ${remainder} dk` : ''}` : `${remainder} dk`
}
