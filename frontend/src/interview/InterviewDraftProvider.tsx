import { createContext, useContext, useState, type ReactNode } from 'react'

import { demoCvs, initialDraft, type DemoCv, type InterviewDraft, type PreparationConfiguration } from './draft'

type State = {
  cvs: readonly DemoCv[]
  draft: InterviewDraft
  preparation: PreparationConfiguration | null
}

type EditableDraft = Partial<Pick<InterviewDraft, 'roleId' | 'jobTitle' | 'mode'>>

type DraftContext = State & {
  updateDraft: (changes: EditableDraft) => void
  selectCv: (id: string | null) => void
  removeCv: (id: string) => void
  savePreparation: () => boolean
  resetDraft: () => void
}

const Context = createContext<DraftContext | null>(null)

export function InterviewDraftProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => ({
    cvs: import.meta.env.DEV ? demoCvs : [], draft: initialDraft, preparation: null,
  }))

  function updateDraft(changes: EditableDraft) {
    setState((previous) => ({ ...previous, draft: { ...previous.draft, ...changes }, preparation: null }))
  }

  function selectCv(id: string | null) {
    if (!import.meta.env.DEV) return
    setState((previous) => {
      if (id !== null && !previous.cvs.some((cv) => cv.id === id)) return previous
      return { ...previous, draft: { ...previous.draft, cvId: id }, preparation: null }
    })
  }

  function removeCv(id: string) {
    if (!import.meta.env.DEV) return
    setState((previous) => ({
      cvs: previous.cvs.filter((cv) => cv.id !== id),
      draft: previous.draft.cvId === id ? { ...previous.draft, cvId: null } : previous.draft,
      preparation: previous.preparation?.cvId === id ? null : previous.preparation,
    }))
  }

  function savePreparation() {
    if (!import.meta.env.DEV) return false
    const { roleId, mode, jobTitle, cvId } = state.draft
    if (!roleId || !mode || jobTitle.length > 120 || (cvId && !state.cvs.some((cv) => cv.id === cvId))) return false
    setState((previous) => ({
      ...previous, preparation: { ...previous.draft, roleId, mode, jobTitle: jobTitle.trim() },
    }))
    return true
  }

  function resetDraft() {
    setState((previous) => ({ ...previous, draft: initialDraft, preparation: null }))
  }

  return <Context value={{ ...state, updateDraft, selectCv, removeCv, savePreparation, resetDraft }}>{children}</Context>
}

export function useInterviewDraft() {
  const state = useContext(Context)
  if (!state) throw new Error('Mülakat taslağı sağlayıcısı bulunamadı.')
  return state
}
