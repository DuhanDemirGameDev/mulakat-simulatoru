import { demoInterviews } from '@/dashboard/interviews'

import type { ContentAnalysis, ExpressionClass, ExpressionSlice, FeedbackReport, SpeechAnalysis, VisualAnalysis } from './types'
import { hasExampleReport } from './reportAvailability'

type ExampleAnalysis = {
  content: Omit<ContentAnalysis, 'score'>
  speech?: SpeechAnalysis
  visual?: VisualAnalysis
}

// RAVDESS v1 deney etiketleri ve örnek dağılım. Nihai model sınıfları değildir.
const expressionLabels: Record<ExpressionClass, [string, string]> = {
  neutral: ['Nötr', 'var(--primary)'],
  calm: ['Sakin', 'var(--secondary)'],
  happy: ['Mutlu', 'var(--accent)'],
  sad: ['Üzgün', 'var(--info)'],
  angry: ['Kızgın', 'var(--error)'],
  fearful: ['Korkmuş', 'var(--warning)'],
  disgust: ['Tiksinmiş', 'var(--success)'],
  surprised: ['Şaşkın', 'var(--muted-foreground)'],
}

const expressionPercent: Record<ExpressionClass, number> = {
  neutral: 43, calm: 22, happy: 15, sad: 5, angry: 4, fearful: 3, disgust: 2, surprised: 6,
}

const distribution: ExpressionSlice[] = (Object.keys(expressionLabels) as ExpressionClass[]).map((key) => ({
  label: expressionLabels[key][0], percent: expressionPercent[key], fill: expressionLabels[key][1],
}))

const examples: Readonly<Partial<Record<string, ExampleAnalysis>>> = {
  'ornek-106': {
    content: {
      criteria: [
        { label: 'Soruyla ilgililik', score: 90 },
        { label: 'Yanıt bütünlüğü', score: 82 },
        { label: 'Anlatım açıklığı', score: 86 },
        { label: 'Destekleyici örnekler', score: 78 },
      ],
      questions: [
        {
          question: 'Karşılaştığınız bir problemi nasıl çözdüğünüzü anlatır mısınız?',
          evaluation: 'Örnek değerlendirmede problem ve çözüm adımları açık, sonucun etkisi ise sınırlı anlatılmış.',
          suggestion: 'Kendi katkını ve çözümün gözlemlenebilir sonucunu birer cümleyle belirt.',
        },
        {
          question: 'Bir ekip çalışmasındaki deneyiminizi paylaşır mısınız?',
          evaluation: 'Örnek değerlendirmede ekip içindeki rol ve iş birliği biçimi ayırt edilebiliyor.',
          suggestion: 'Ekip kararını nasıl şekillendirdiğini kısa bir örnekle somutlaştır.',
        },
      ],
      recommendations: {
        strengths: ['Sorunun odağına doğrudan yanıt verme', 'Çözüm adımlarını anlaşılır bir sırada aktarma'],
        improvements: ['Örneklerde sonucun etkisini daha somut belirtme', 'Ekip çalışmasındaki kişisel katkıyı ayırt etme'],
      },
    },
    speech: { wordsPerMinute: 132, fillerCount: 8, pauseSeconds: 24.5 },
    visual: {
      distribution,
      orientation: 'Örnek gözlemde baş yönü çoğunlukla karşıya dönük.',
      framing: 'Yüz, örnek kadrajın orta bölümünde görülüyor.',
    },
  },
  'ornek-105': {
    content: {
      criteria: [
        { label: 'Soruyla ilgililik', score: 84 },
        { label: 'Yanıt bütünlüğü', score: 78 },
        { label: 'Anlatım açıklığı', score: 80 },
        { label: 'Destekleyici örnekler', score: 74 },
      ],
      questions: [{
        question: 'Bir ekip çalışmasındaki deneyiminizi paylaşır mısınız?',
        evaluation: 'Örnek değerlendirmede ekip hedefi anlaşılır, atılan adımlar genel düzeyde kalmış.',
        suggestion: 'Kendi sorumluluğunu ve attığın bir adımı açıkça belirt.',
      }],
      recommendations: {
        strengths: ['Ekip hedefini anlaşılır biçimde açıklama'],
        improvements: ['Kişisel sorumluluğu somut bir adımla destekleme'],
      },
    },
    speech: { wordsPerMinute: 118, fillerCount: 6, pauseSeconds: 19.2 },
  },
}

export function getExampleReport(id: string): FeedbackReport | null {
  const record = demoInterviews.find((item) => item.id === id)
  if (!hasExampleReport(record)) return null
  const example = examples[id]
  return {
    source: 'example',
    session: {
      id: record.id, role: record.title, jobTitle: record.jobTitle, mode: record.mode, language: 'tr',
      elapsedMs: record.durationMinutes * 60_000, endedOn: record.completedOn, reason: record.status,
    },
    content: record.contentScore === undefined
      ? { status: 'unavailable', reason: 'no-example' }
      : { status: 'available', data: { ...example?.content, score: record.contentScore } },
    speech: example?.speech
      ? { status: 'available', data: example.speech }
      : { status: 'unavailable', reason: 'no-example' },
    visual: record.mode === 'audio-only'
      ? { status: 'unavailable', reason: 'audio-only' }
      : example?.visual
        ? { status: 'available', data: example.visual }
        : { status: 'unavailable', reason: 'no-example' },
  }
}
