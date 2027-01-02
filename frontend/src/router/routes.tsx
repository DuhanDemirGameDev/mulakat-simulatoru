import { lazy, Suspense } from 'react'
import { Link, Outlet, type RouteObject } from 'react-router'
import type { ReactElement } from 'react'

import { AccountDemoProvider } from '@/account/AccountDemoProvider'
import { ProfilePage } from '@/account/ProfilePage'
import { SettingsPage } from '@/account/SettingsPage'
import { App } from '@/App'
import { LoginPage } from '@/auth/LoginPage'
import { RegistrationPage } from '@/auth/RegistrationPage'
import { PagePlaceholder } from '@/components/PagePlaceholder'
import { CVManagementPage } from '@/cv/CVManagementPage'
import { DashboardPage } from '@/dashboard/DashboardPage'
import { InterviewHistoryPage } from '@/history/InterviewHistoryPage'
import { InterviewConfigurationPage } from '@/interview/InterviewConfigurationPage'
import { InterviewDraftProvider } from '@/interview/InterviewDraftProvider'
import { InterviewPreparationPage } from '@/interview/preparation/InterviewPreparationPage'
import { InterviewCompletionPage } from '@/interview/room/InterviewCompletionPage'
import { InterviewRoomPage } from '@/interview/room/InterviewRoomPage'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { FocusedLayout } from '@/layouts/FocusedLayout'
import { InterviewFeedbackPage } from '@/report/InterviewFeedbackPage'

import { appPages, focusedPages, type Page } from './pages'

const implementedPages: Readonly<Partial<Record<string, ReactElement>>> = {
  '/panel': <DashboardPage />,
  '/profil': <ProfilePage />,
  '/ayarlar': <SettingsPage />,
  '/gecmis': <InterviewHistoryPage />,
  '/ozgecmisler': <CVManagementPage />,
  '/mulakat/yeni': <InterviewConfigurationPage />,
  '/mulakat/hazirlik': <InterviewPreparationPage />,
  '/mulakat/oturum/:id': <InterviewRoomPage />,
  '/mulakat/:id/tamamlandi': <InterviewCompletionPage />,
  '/mulakat/:id/rapor': <InterviewFeedbackPage />,
}

function pageRoute(page: Page): RouteObject {
  return {
    path: page.path,
    handle: { title: page.title },
    element: implementedPages[page.path] ?? <PagePlaceholder {...page} />,
  }
}

const Preview = import.meta.env.DEV
  ? lazy(() => import('@/dev/DesignSystemPreview').then(({ DesignSystemPreview }) => ({
      default: DesignSystemPreview,
    })))
  : null

const VisualDemo = import.meta.env.DEV
  ? lazy(() => import('@/dev/visual-demo/VisualDemoPage').then(({ VisualDemoPage }) => ({
      default: VisualDemoPage,
    })))
  : null

const pageRoutes: RouteObject[] = [
  { path: '/', element: <App /> },
  {
    element: <InterviewDraftProvider><Outlet /></InterviewDraftProvider>,
    children: [
      { element: <AppLayout />, children: appPages.map(pageRoute) },
      { element: <FocusedLayout />, children: focusedPages.map(pageRoute) },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      { path: '/giris', element: <LoginPage /> },
      { path: '/kayit', element: <RegistrationPage /> },
    ],
  },
  ...(Preview ? [{
    path: '/tasarim-sistemi',
    element: (
      <Suspense fallback={<p role="status" className="p-6">Tasarım sistemi yükleniyor…</p>}>
        <Preview />
      </Suspense>
    ),
  }] : []),
  ...(VisualDemo ? [{
    path: '/gorsel-demo',
    element: (
      <Suspense fallback={<p role="status" className="p-6">Görsel analiz demosu yükleniyor…</p>}>
        <VisualDemo />
      </Suspense>
    ),
  }] : []),
  {
    path: '*',
    element: (
      <main className="mx-auto grid min-h-dvh max-w-lg content-center justify-items-start gap-4 px-6 py-8">
        <span className="text-sm font-semibold text-primary">404</span>
        <h1 className="text-3xl font-semibold tracking-tight">Sayfa bulunamadı</h1>
        <p className="text-muted-foreground">Bu adrese ait bir sayfa bulunamadı.</p>
        <Link className="rounded-control text-sm font-semibold text-primary-hover underline underline-offset-4" to="/panel">
          Ana sayfaya dön
        </Link>
      </main>
    ),
  },
]

export const routes: RouteObject[] = [{
  element: <AccountDemoProvider><Outlet /></AccountDemoProvider>,
  children: pageRoutes,
}]
