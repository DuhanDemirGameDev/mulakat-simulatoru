import type { CompletedInterview, InterviewRecord } from '@/dashboard/interviews'

export function hasExampleReport(record: InterviewRecord | undefined): record is CompletedInterview {
  return record?.status === 'completed'
}
