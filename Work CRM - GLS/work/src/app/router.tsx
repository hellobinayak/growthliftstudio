import { createBrowserRouter, RouterProvider } from 'react-router-dom'

import { AppLayout } from '@/components/layout/app-layout'
import { ResetPasswordScreen } from '@/components/auth/ResetPasswordScreen'

import { OverviewPage } from '@/modules/overview/pages/overview-page'
import { ContentStudioPage } from '@/modules/content/pages/content-studio-page'
import { CrmStudioPage } from '@/modules/crm/pages/crm-studio-page'
import { TasksStudioPage } from '@/modules/tasks/pages/tasks-studio-page'
import { KnowledgeHubPage } from '@/modules/knowledge/pages/knowledge-hub-page'
import { IntegrationsHubPage } from '@/modules/integrations/pages/integrations-hub-page'
import { SettingsHubPage } from '@/modules/settings/pages/settings-hub-page'
import { AnalyticsCenterPage } from '@/modules/analytics/pages/analytics-center-page'

export const router = createBrowserRouter([
  {
    path: '/reset-password',
    Component: ResetPasswordScreen,
  },
  {
    path: '/',
    Component: AppLayout as unknown as React.ComponentType<{}>,
    children: [
      { path: '/', Component: OverviewPage },
      { path: 'overview', Component: OverviewPage },
      { path: 'content', Component: ContentStudioPage },
      { path: 'crm', Component: CrmStudioPage },
      { path: 'analytics', Component: AnalyticsCenterPage },
      { path: 'tasks', Component: TasksStudioPage },
      { path: 'knowledge', Component: KnowledgeHubPage },
      { path: 'integrations', Component: IntegrationsHubPage },
      { path: 'settings', Component: SettingsHubPage },
    ] as const,
  },
])

export default function Router() {
  return <RouterProvider router={router} />
}
