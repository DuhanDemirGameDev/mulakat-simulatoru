import { FileText, Upload } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { CvMetadata } from '@/interview/draft'
import { cn } from '@/lib/utils'

import { checkCvFile, formatCvSize } from './files'

export function CVUploadArea() {
  const input = useRef<HTMLInputElement>(null)
  const choose = useRef<HTMLButtonElement>(null)
  const [candidate, setCandidate] = useState<CvMetadata | null>(null)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const dev = import.meta.env.DEV

  function select(files: FileList | null) {
    if (!dev || !files?.length) return
    setCandidate(null)
    if (files.length !== 1) {
      setError('Her seferinde bir dosya seçin.')
      return
    }
    const file = files[0]
    if (!file) return
    const result = checkCvFile(file)
    setError('error' in result ? result.error : '')
    setCandidate('metadata' in result ? result.metadata : null)
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    select(event.dataTransfer.files)
  }

  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold">Dosya Seçimi</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {dev ? 'Örnek bir dosyanın biçimini ve boyutunu yerel olarak kontrol et.' : 'Özgeçmiş yükleme hizmeti henüz kullanıma açık değil.'}
        </p>
      </CardHeader>
      <CardContent className="grid gap-4">
        {dev && (
          <>
            <div
              className={cn('grid justify-items-center gap-3 rounded-card border border-dashed border-input bg-background p-5 text-center sm:p-6', dragging && 'border-primary bg-primary-light')}
              onDragOver={(event) => {
                event.preventDefault()
                event.dataTransfer.dropEffect = 'copy'
                setDragging(true)
              }}
              onDragLeave={(event) => {
                if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false)
              }}
              onDrop={drop}
            >
              <span className="grid size-10 place-items-center rounded-control bg-primary-light text-primary">
                <Upload aria-hidden="true" className="size-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">Dosyanı buraya bırak</p>
                <p id="cv-file-rules" className="mt-1 text-xs text-muted-foreground">PDF veya DOCX · En fazla 5 MB (5 MiB)</p>
              </div>
              <input
                ref={input}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                aria-label="Özgeçmiş dosyası"
                hidden
                onChange={(event) => {
                  select(event.currentTarget.files)
                  event.currentTarget.value = ''
                }}
              />
              <Button ref={choose} variant="outline" className="min-h-11" aria-describedby={error ? 'cv-file-rules cv-file-error' : 'cv-file-rules'} onClick={() => input.current?.click()}>
                Dosya Seç
              </Button>
            </div>
            {error && (
              <Alert role="alert" variant="error">
                <AlertDescription id="cv-file-error">{error}</AlertDescription>
              </Alert>
            )}
            {candidate && (
              <div className="flex flex-wrap items-center gap-3 rounded-control border border-border px-3 py-2">
                <FileText aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <div role="status" className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold wrap-anywhere">{candidate.name}</p>
                  <p className="text-xs text-muted-foreground">{candidate.format} · {formatCvSize(candidate.size)} · Yerel seçim</p>
                </div>
                <Button
                  variant="ghost"
                  className="min-h-11"
                  onClick={() => {
                    setCandidate(null)
                    choose.current?.focus()
                  }}
                >
                  Seçimi Temizle
                </Button>
              </div>
            )}
          </>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          {dev ? 'Dosya içeriği okunmaz veya sunucuya gönderilmez. Yerel seçim mülakata eklenmez.' : 'Özgeçmiş eklemeden mülakat tercihlerini inceleyebilirsin.'}
        </p>
      </CardContent>
    </Card>
  )
}
