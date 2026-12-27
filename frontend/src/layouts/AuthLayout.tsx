import { Outlet } from 'react-router'

export function AuthLayout() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-lg content-center px-4 py-8 sm:px-6">
      <Outlet />
    </main>
  )
}
