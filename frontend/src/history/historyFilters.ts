import type { InterviewRecord } from '@/dashboard/interviews'
import type { InterviewMode } from '@/interview/draft'

export const historyStatuses = {
  completed: 'Tamamlandı',
  'in-progress': 'Devam ediyor',
} satisfies Record<InterviewRecord['status'], string>

export const historySortOptions = {
  newest: 'En Yeni',
  oldest: 'En Eski',
  highest: 'En Yüksek İçerik Puanı',
  lowest: 'En Düşük İçerik Puanı',
} as const

export type HistoryFilters = {
  search: string
  mode: InterviewMode | ''
  status: InterviewRecord['status'] | ''
  sort: keyof typeof historySortOptions
}

export const defaultHistoryFilters: HistoryFilters = { search: '', mode: '', status: '', sort: 'newest' }

function turkishSearchKey(value: string) {
  return value.trim().normalize('NFC').toLocaleLowerCase('tr-TR')
}

function dateOrder(first: InterviewRecord, second: InterviewRecord, oldest = false) {
  if (first.status !== 'completed' || second.status !== 'completed') {
    if (first.status === second.status) return 0
    return first.status === 'completed' ? -1 : 1
  }
  const direction = oldest ? 1 : -1
  return direction * first.completedOn.localeCompare(second.completedOn)
}

function scoreOrder(first: InterviewRecord, second: InterviewRecord, lowest: boolean) {
  const a = first.status === 'completed' ? first.contentScore : undefined
  const b = second.status === 'completed' ? second.contentScore : undefined
  if (a === undefined || b === undefined) {
    if (a === b) return 0
    return a === undefined ? 1 : -1
  }
  return lowest ? a - b : b - a
}

export function filterInterviewHistory(records: readonly InterviewRecord[], filters: HistoryFilters) {
  const query = turkishSearchKey(filters.search)
  return records.filter((record) => {
    if (filters.status && record.status !== filters.status) return false
    if (filters.mode && (record.status !== 'completed' || record.mode !== filters.mode)) return false
    return turkishSearchKey(record.title).includes(query)
      || Boolean(record.jobTitle && turkishSearchKey(record.jobTitle).includes(query))
  }).sort((first, second) => {
    if (filters.sort === 'highest' || filters.sort === 'lowest') {
      const byScore = scoreOrder(first, second, filters.sort === 'lowest')
      if (byScore) return byScore
    }
    return dateOrder(first, second, filters.sort === 'oldest') || first.id.localeCompare(second.id, 'tr-TR')
  })
}
