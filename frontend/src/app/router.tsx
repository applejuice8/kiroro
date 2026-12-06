import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { NotFound, RouteError } from '@/pages/NotFoundPage'

const page = <T extends string>(loader: () => Promise<Record<T, React.ComponentType>>, name: T) => ({
  lazy: async () => ({ Component: (await loader())[name] }),
})

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, element: <Navigate to="/agents" replace /> },
          { path: 'agents', ...page(() => import('@/pages/AgentsPage'), 'AgentsPage') },
          { path: 'reported-numbers', ...page(() => import('@/pages/ReportedNumbersPage'), 'ReportedNumbersPage') },
          { path: 'agents/:id', ...page(() => import('@/pages/AgentDetailPage'), 'AgentDetailPage') },
          { path: 'knowledge', ...page(() => import('@/pages/KnowledgePage'), 'KnowledgePage') },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
])
