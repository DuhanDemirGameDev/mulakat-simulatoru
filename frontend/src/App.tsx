import { useEffect, useState } from 'react'

import { fetchHealth, type Health } from './api/client'
import { Button } from './components/ui/button'

type State = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; health: Health }

function describe(state: State): { api: string; database: string } {
  if (state.kind === 'loading') return { api: 'denetleniyor…', database: 'denetleniyor…' }
  if (state.kind === 'error') return { api: 'ulaşılamıyor', database: 'bilinmiyor' }
  return { api: 'bağlı', database: state.health.database === 'ok' ? 'bağlı' : 'ulaşılamıyor' }
}

export function App() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchHealth(controller.signal)
      .then((health) => setState({ kind: 'ready', health }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ kind: 'error' })
      })
    return () => controller.abort()
  }, [attempt])

  const { api, database } = describe(state)
  const healthy = state.kind === 'ready' && state.health.status === 'ok'

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold text-foreground">3D Mülakat Simülatörü</h1>
      <p className="text-muted-foreground">API ve veritabanı bağlantı durumu.</p>
      <dl
        aria-live="polite"
        className="grid grid-cols-2 gap-y-2 rounded-card border border-border bg-card p-4 text-foreground"
      >
        <dt>API</dt>
        <dd data-testid="api-status">{api}</dd>
        <dt>Veritabanı</dt>
        <dd data-testid="db-status">{database}</dd>
        {state.kind === 'ready' && (
          <>
            <dt>Test modu</dt>
            <dd data-testid="test-mode">{state.health.test_mode ? 'açık' : 'kapalı'}</dd>
          </>
        )}
      </dl>
      {state.kind !== 'loading' && !healthy && (
        <div role="alert" className="text-error-foreground">
          <p>Servislerden biri çalışmıyor. README’deki başlatma adımlarını denetleyin.</p>
          <Button
            className="mt-3 min-h-11"
            onClick={() => {
              setState({ kind: 'loading' })
              setAttempt((value) => value + 1)
            }}
          >
            Yeniden dene
          </Button>
        </div>
      )}
    </main>
  )
}
