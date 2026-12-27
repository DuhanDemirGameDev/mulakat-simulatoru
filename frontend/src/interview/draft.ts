export const roles = [
  { id: 'yazilim-gelistirici', label: 'Yazılım Geliştirici' },
  { id: 'frontend-gelistirici', label: 'Frontend Geliştirici' },
  { id: 'veri-analisti', label: 'Veri Analisti' },
  { id: 'is-analisti', label: 'İş Analisti' },
  { id: 'finans-uzmani', label: 'Finans Uzmanı' },
  { id: 'insan-kaynaklari-uzmani', label: 'İnsan Kaynakları Uzmanı' },
  { id: 'pazarlama-uzmani', label: 'Pazarlama Uzmanı' },
  { id: 'musteri-temsilcisi', label: 'Müşteri Temsilcisi' },
] as const

export const interviewModes = [
  { id: 'camera-audio', label: 'Kameralı ve sesli mülakat', description: 'Mikrofon ve kamera gerekir.' },
  { id: 'audio-only', label: 'Yalnızca sesli mülakat', description: 'Mikrofon gerekir. Görsel analiz yapılmaz.' },
] as const

export type RoleId = (typeof roles)[number]['id']
export type InterviewMode = (typeof interviewModes)[number]['id']

export type InterviewDraft = {
  roleId: RoleId | ''
  jobTitle: string
  language: 'tr'
  mode: InterviewMode | ''
  cvId: string | null
}

export type PreparationConfiguration = InterviewDraft & { roleId: RoleId; mode: InterviewMode }

export type DeviceReadiness = { microphone: boolean; camera: boolean }
export type DemoInterviewHandoff = {
  sessionId: string
  configuration: PreparationConfiguration
  readiness: DeviceReadiness
}

export const initialDraft: InterviewDraft = {
  roleId: '', jobTitle: '', language: 'tr', mode: '', cvId: null,
}

export type CvFormat = 'PDF' | 'DOCX'
export type CvMetadata = { name: string; format: CvFormat; size: number }
export type DemoCv = CvMetadata & { id: string }

export const demoCvs: readonly DemoCv[] = [
  { id: 'ornek-cv-1', name: 'Ornek-Yazilim-Ozgecmisi.pdf', format: 'PDF', size: 184320 },
  { id: 'ornek-cv-2', name: 'Ornek-Genel-Ozgecmis.docx', format: 'DOCX', size: 96256 },
]
