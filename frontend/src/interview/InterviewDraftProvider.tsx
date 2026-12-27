import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

import { useAccountDemo } from '@/account/AccountDemoProvider'

import {
  demoCvs, initialDraft, interviewModes, roles,
  type DemoCv, type DemoInterviewHandoff, type DeviceReadiness, type InterviewDraft, type PreparationConfiguration,
} from './draft'
import {
  canProgress, demoQuestions, devicesReady, interviewNow, makeCompletion,
  type CompletionReason, type DemoCompletion, type DemoRoomSession,
} from './session'

type State = {
  cvs: readonly DemoCv[]
  draft: InterviewDraft
  draftStarted: boolean
  preparation: PreparationConfiguration | null
  handoff: DemoRoomSession | null
  completion: DemoCompletion | null
}

type EditableDraft = Partial<Pick<InterviewDraft, 'roleId' | 'jobTitle' | 'mode'>>

type DraftContext = State & {
  updateDraft: (changes: EditableDraft) => void
  initializeDraft: () => void
  selectCv: (id: string | null) => void
  removeCv: (id: string) => void
  savePreparation: () => boolean
  switchPreparationToAudio: () => void
  startDemo: (readiness: DeviceReadiness) => DemoInterviewHandoff | null
  beginRoom: (id: string, readiness: DeviceReadiness) => void
  advanceRoom: (id: string, index: number, readiness: DeviceReadiness) => void
  switchRoomToAudio: (id: string) => void
  finishRoom: (id: string, index: number, reason: CompletionReason, readiness: DeviceReadiness) => boolean
  resetDraft: () => void
}

const Context = createContext<DraftContext | null>(null)

export function InterviewDraftProvider({ children }: { children: ReactNode }) {
  const { defaultMode } = useAccountDemo()
  const [state, setState] = useState<State>(() => ({
    cvs: import.meta.env.DEV ? demoCvs : [], draft: initialDraft, draftStarted: false,
    preparation: null, handoff: null, completion: null,
  }))

  const initializeDraft = useCallback(() => {
    setState((previous) => previous.draftStarted ? previous : ({
      ...previous, draftStarted: true, draft: { ...initialDraft, mode: defaultMode ?? '' },
    }))
  }, [defaultMode])

  function updateDraft(changes: EditableDraft) {
    setState((previous) => ({ ...previous, draftStarted: true, draft: { ...previous.draft, ...changes }, preparation: null, handoff: null }))
  }

  function selectCv(id: string | null) {
    if (!import.meta.env.DEV) return
    setState((previous) => {
      if (id !== null && !previous.cvs.some((cv) => cv.id === id)) return previous
      const draft: InterviewDraft = previous.draftStarted ? previous.draft : { ...initialDraft, mode: defaultMode ?? '' }
      return { ...previous, draftStarted: true, draft: { ...draft, cvId: id }, preparation: null, handoff: null }
    })
  }

  function removeCv(id: string) {
    if (!import.meta.env.DEV) return
    setState((previous) => ({
      ...previous,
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
    setState((previous) => ({
      ...previous, handoff: { ...handoff, startedAt: null, questionIndex: 0, lastAdvancedAt: null },
    }))
    return handoff
  }

  function beginRoom(id: string, readiness: DeviceReadiness) {
    if (!import.meta.env.DEV) return
    const now = interviewNow()
    setState((previous) => {
      const room = previous.handoff
      if (!room || room.sessionId !== id || room.startedAt !== null || !devicesReady(room.configuration.mode, readiness)) return previous
      return { ...previous, handoff: { ...room, startedAt: now, lastAdvancedAt: now } }
    })
  }

  function advanceRoom(id: string, index: number, readiness: DeviceReadiness) {
    if (!import.meta.env.DEV) return
    const now = interviewNow()
    setState((previous) => {
      const room = previous.handoff
      if (!room || room.sessionId !== id || index >= demoQuestions.length - 1
        || !devicesReady(room.configuration.mode, readiness) || !canProgress(room, index, now)) return previous
      return { ...previous, handoff: { ...room, questionIndex: index + 1, lastAdvancedAt: now } }
    })
  }

  function switchRoomToAudio(id: string) {
    if (!import.meta.env.DEV) return
    setState((previous) => {
      const room = previous.handoff
      if (!room || room.sessionId !== id || room.configuration.mode === 'audio-only') return previous
      const configuration: PreparationConfiguration = { ...room.configuration, mode: 'audio-only' }
      return {
        ...previous,
        draft: { ...previous.draft, mode: 'audio-only' },
        preparation: configuration,
        handoff: { ...room, configuration, readiness: { ...room.readiness, camera: false } },
      }
    })
  }

  function finishRoom(id: string, index: number, reason: CompletionReason, readiness: DeviceReadiness) {
    const room = state.handoff
    if (!import.meta.env.DEV || !room || room.sessionId !== id) return false
    const now = interviewNow()
    if (reason === 'completed' && (!devicesReady(room.configuration.mode, readiness) || !canProgress(room, index, now))) return false
    const completion = makeCompletion(room, reason, now)
    if (!completion) return false
    setState((previous) => previous.handoff === room ? { ...previous, handoff: null, completion } : previous)
    return true
  }

  function resetDraft() {
    setState((previous) => ({ ...previous, draft: initialDraft, draftStarted: false, preparation: null, handoff: null }))
  }

  return (
    <Context value={{
      ...state, initializeDraft, updateDraft, selectCv, removeCv, savePreparation, switchPreparationToAudio,
      startDemo, beginRoom, advanceRoom, switchRoomToAudio, finishRoom, resetDraft,
    }}>
      {children}
    </Context>
  )
}

export function useInterviewDraft() {
  const state = useContext(Context)
  if (!state) throw new Error('Mülakat taslağı sağlayıcısı bulunamadı.')
  return state
}
