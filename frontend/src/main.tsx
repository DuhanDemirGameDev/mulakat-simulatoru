import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './App'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('#root bulunamadı')

const Preview =
  import.meta.env.DEV && location.pathname.replace(/\/$/, '') === '/tasarim-sistemi'
    ? lazy(() => import('./dev/DesignSystemPreview').then(({ DesignSystemPreview }) => ({
        default: DesignSystemPreview,
      })))
    : null

createRoot(root).render(
  <StrictMode>
    {Preview ? (
      <Suspense fallback={<p role="status" className="p-6">Tasarım sistemi yükleniyor…</p>}>
        <Preview />
      </Suspense>
    ) : <App />}
  </StrictMode>,
)
