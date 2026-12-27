import { createContext, useContext, useState, type ReactNode } from 'react'

import {
  demoCvs, initialDraft, interviewModes, roles,
  type DemoCv, type DemoInterviewHandoff, type DeviceReadiness, type InterviewDraft, type PreparationConfiguration,
} from './draft'

type State = {
  cvs: readonly DemoCv[]
  draft: InterviewDraft
  preparation: PreparationConfiguration | null
  handoff: DemoInterviewHandoff | null
}

type EditableDraft = Partial<Pick<InterviewDraft, 'roleId' | 'jobTitle' | 'mode'>>

type DraftContext = State & {
  updateDraft: (changes: EditableDraft) => void
  selectCv: (id: string | null) => void
  removeCv: (id: string) => void
  savePreparation: () => boolean
  switchPreparationToAudio: () => void
  startDemo: (readiness: DeviceReadiness) => DemoInterviewHandoff | null
  resetDraft: () => void
}

const Context = createContext<DraftContext | null>(null)

export function InterviewDraftProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => ({
    cvs: import.meta.env.DEV ? demoCvs : [], draft: initialDraft, preparation: null, handoff: null,
  }))

  function updateDraft(changes: EditableDraft) {
    setState((previous) => ({ ...previous, draft: { ...previous.draft, ...changes }, preparation: null, handoff: null }))
  }

  function selectCv(id: string | null) {
    if (!import.meta.env.DEV) return
    setState((previous) => {
      if (id !== null && !previous.cvs.some((cv) => cv.id === id)) return previous
      return { ...previous, draft: { ...previous.draft, cvId: id }, preparation: null, handoff: null }
    })
  }

  function removeCv(id: string) {
    if (!import.meta.env.DEV) return
    setState((previous) => ({
      cvs: previous.cvs.filter((cv) => cv.id !== id),
      draft: previous.draft.cvId === id ? { ...previous.draft, cvId: null } : previous.draft,
      preparation: previous.preparation?.cvId === id ? null : previous.preparation,
      handoff: previous.handoff?.configuration.cvId === id ? null : previous.handoff,
    }))
  }

  function savePreparation() {
    if (!import.meta.env.DEV) return false
    const { roleId, mode, jobTitle, cvId } = state.draft
    if (!roleId || !mode || jobTitle.length > 120 || (cvId && !state.cvs.some((cv) => cv.id === cvId))) return false
    setState((previous) => ({
      ...previous, preparation: { ...previous.draft, roleId, mode, jobTitle: jobTitle.trim() }, handoff: null,
    }))
    return true
  }

  function switchPreparationToAudio() {
    if (!import.meta.env.DEV) return
    setState((previous) => previous.preparation ? ({
      ...previous,
      draft: { ...previous.draft, mode: 'audio-only' },
      preparation: { ...previous.preparation, mode: 'audio-only' },
      handoff: null,
    }) : previous)
  }

  function startDemo(readiness: DeviceReadiness) {
    const configuration = state.preparation
    if (!import.meta.env.DEV || !configuration || !readiness.microphone) return null
    if (!roles.some((role) => role.id === configuration.roleId)
      || !interviewModes.some((mode) => mode.id === configuration.mode)
      || configuration.language !== 'tr' || configuration.jobTitle.length > 120
      || (configuration.cvId !== null && !state.cvs.some((cv) => cv.id === configuration.cvId))
      || (configuration.mode === 'camera-audio' && !readiness.camera)) return null
    const handoff: DemoInterviewHandoff = {
      sessionId: `hazirlik-demo-${crypto.randomUUID()}`,
      configuration,
      readiness: { microphone: true, camera: configuration.mode === 'camera-audio' },
    }
    setState((previous) => ({ ...previous, handoff }))
    return handoff
  }

  function resetDraft() {
    setState((previous) => ({ ...previous, draft: initialDraft, preparation: null, handoff: null }))
  }

  return (
    <Context value={{ ...state, updateDraft, selectCv, removeCv, savePreparation, switchPreparationToAudio, startDemo, resetDraft }}>
      {children}
    </Context>
  )
}

export function useInterviewDraft() {
  const state = useContext(Context)
  if (!state) throw new Error('Mülakat taslağı sağlayıcısı bulunamadı.')
  return state
}
