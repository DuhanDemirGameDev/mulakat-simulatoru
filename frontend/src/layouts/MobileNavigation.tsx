import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'

import { Sidebar } from './Sidebar'

export function MobileNavigation() {
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!open) return
    const panel = dialog.current
    if (!panel) return
    panel.showModal()
    const desktop = window.matchMedia('(min-width: 64rem)')
    const closeOnDesktop = () => {
      if (desktop.matches) panel.close()
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => {
      desktop.removeEventListener('change', closeOnDesktop)
      panel.close()
    }
  }, [open])

  return (
    <div className="lg:hidden">
      <Button
        variant="ghost"
        className="size-10 p-0"
        aria-label="Gezinme menüsünü aç"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? 'mobile-navigation' : undefined}
        onClick={() => setOpen(true)}
      >
        <Menu aria-hidden="true" />
      </Button>
      {open && (
        <dialog
          ref={dialog}
          id="mobile-navigation"
          aria-label="Gezinme menüsü"
          onClose={() => setOpen(false)}
          onClick={(event) => {
            if (event.target === event.currentTarget) event.currentTarget.close()
          }}
          className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[85vw] max-w-80 border-r border-border p-0 text-foreground shadow-lg backdrop:bg-foreground/45"
        >
          <Sidebar closeControl={(
            <Button
              variant="ghost"
              className="ml-auto size-10 shrink-0 p-0"
              aria-label="Gezinme menüsünü kapat"
              onClick={() => dialog.current?.close()}
            >
              <X aria-hidden="true" />
            </Button>
          )} />
        </dialog>
      )}
    </div>
  )
}
