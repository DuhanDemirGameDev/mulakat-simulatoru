import type { DemoInterviewHandoff, DeviceReadiness, PreparationConfiguration } from './draft'

export const demoQuestions = [
  'Kendinizden kısaca bahseder misiniz?',
  'Karşılaştığınız bir problemi nasıl çözdüğünüzü anlatır mısınız?',
  'Bir ekip çalışmasındaki deneyiminizi paylaşır mısınız?',
  'Yeni bir beceriyi öğrenirken nasıl bir yol izlersiniz?',
  'Bu pozisyonda kendinizi nasıl geliştirmek istersiniz?',
] as const

export type DemoRoomSession = DemoInterviewHandoff & {
  startedAt: number | null
  questionIndex: number
  lastAdvancedAt: number | null
}

export type CompletionReason = 'completed' | 'ended-early'

export type DemoCompletion = {
  sessionId: string
  configuration: PreparationConfiguration
  reason: CompletionReason
  startedAt: number
  endedAt: number
  elapsedMs: number
  progressedQuestions: number
  totalQuestions: number
}

export function interviewNow() {
  return performance.timeOrigin + performance.now()
}

export function devicesReady(mode: PreparationConfiguration['mode'], readiness: DeviceReadiness) {
  return readiness.microphone && (mode === 'audio-only' || readiness.camera)
}

export function canProgress(session: DemoRoomSession, expectedIndex: number, now: number) {
  // Tekrar tıklamalarının iki ayrı soruyu atlamasını önler.
  return session.startedAt !== null && session.questionIndex === expectedIndex
    && (session.lastAdvancedAt === null || now - session.lastAdvancedAt >= 400)
}

export function makeCompletion(session: DemoRoomSession, reason: CompletionReason, now: number): DemoCompletion | null {
  if (session.startedAt === null) return null
  if (reason === 'completed' && session.questionIndex !== demoQuestions.length - 1) return null
  return {
    sessionId: session.sessionId,
    configuration: session.configuration,
    reason,
    startedAt: session.startedAt,
    endedAt: now,
    elapsedMs: Math.max(0, now - session.startedAt),
    progressedQuestions: session.questionIndex + (reason === 'completed' ? 1 : 0),
    totalQuestions: demoQuestions.length,
  }
}

export function formatElapsed(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return [hours ? `${hours} sa` : '', minutes ? `${minutes} dk` : '', `${seconds % 60} sn`].filter(Boolean).join(' ')
}
