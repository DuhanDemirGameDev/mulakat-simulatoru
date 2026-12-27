import { Outlet } from 'react-router'

export function FocusedLayout() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-3xl content-center px-4 py-8 sm:px-8">
      <Outlet />
    </main>
  )
}
