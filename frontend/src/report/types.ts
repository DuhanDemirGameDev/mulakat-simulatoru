import type { InterviewMode } from '@/interview/draft'
import type { CompletionReason } from '@/interview/session'

export type UnavailableReason = 'not-analyzed' | 'no-example' | 'audio-only'

export type Analysis<T> =
  | { status: 'available'; data: T }
  | { status: 'unavailable'; reason: UnavailableReason }

export type ReportSession = {
  id: string
  role: string
  jobTitle?: string
  mode: InterviewMode
  language: 'tr'
  elapsedMs: number
  endedOn: string
  reason: CompletionReason
  progress?: { progressed: number; total: number }
}

export type Criterion = { label: string; score: number }
export type QuestionFeedback = { question: string; evaluation: string; suggestion: string }
export type Recommendations = { strengths: readonly string[]; improvements: readonly string[] }

export type ContentAnalysis = {
  score: number
  criteria?: readonly Criterion[]
  questions?: readonly QuestionFeedback[]
  recommendations?: Recommendations
}

export type SpeechAnalysis = {
  wordsPerMinute: number
  fillerCount: number
  pauseSeconds: number
}

export type ExpressionClass = 'neutral' | 'calm' | 'happy' | 'sad' | 'angry' | 'fearful' | 'disgust' | 'surprised'
export type ExpressionSlice = { label: string; percent: number; fill: string }

export type VisualAnalysis = {
  distribution: readonly ExpressionSlice[]
  orientation: string
  framing: string
}

export type FeedbackReport = {
  source: 'session' | 'example'
  session: ReportSession
  content: Analysis<ContentAnalysis>
  speech: Analysis<SpeechAnalysis>
  visual: Analysis<VisualAnalysis>
}
