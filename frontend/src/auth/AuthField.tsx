import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Props = Pick<ComponentProps<typeof Input>, 'name' | 'type' | 'autoComplete'> & {
  id: string
  label: string
  error?: string
  hint?: string
}

export function AuthField({ id, label, error, hint, type = 'text', ...props }: Props) {
  const [visible, setVisible] = useState(false)
  const password = type === 'password'
  const Icon = visible ? EyeOff : Eye
  const description = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')

  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          {...props}
          id={id}
          type={password && visible ? 'text' : type}
          required
          spellCheck={false}
          className={password ? 'min-h-11 pr-14' : 'min-h-11'}
          aria-invalid={error ? true : undefined}
          aria-describedby={description || undefined}
        />
        {password && (
          <Button
            variant="ghost"
            className="absolute inset-y-0 right-0 w-11 p-0 outline-offset-[-4px]"
            aria-label={`${label} görünürlüğü`}
            aria-controls={id}
            aria-pressed={visible}
            onClick={() => setVisible((current) => !current)}
          >
            <Icon aria-hidden="true" />
          </Button>
        )}
      </div>
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-sm text-error-foreground">{error}</p>}
    </div>
  )
}
