import { Navigate, createBrowserRouter, type RouteObject } from 'react-router-dom'
import { RequireAuth } from '@/app/RequireAuth'
import { PlaceholderPage } from '@/components/page/PlaceholderPage'
import { allNavItems } from '@/config/nav.config'
import ActivityPage from '@/pages/ActivityPage'
import LeaderboardPage from '@/pages/LeaderboardPage'
import MyKpisPage from '@/pages/MyKpisPage'
import ReportsPage from '@/pages/ReportsPage'
import InboxPage from '@/pages/InboxPage'
import DialerPage from '@/pages/DialerPage'
import BuyerBlastPage from '@/pages/BuyerBlastPage'
import ContractsPage from '@/pages/ContractsPage'
import ContractTemplatePage from '@/pages/ContractTemplatePage'
import TasksPage from '@/pages/TasksPage'
import ContactsPage from '@/pages/ContactsPage'
import DispoDatabasePage from '@/pages/DispoDatabasePage'
import AtlasChatPage from '@/pages/AtlasChatPage'
import SopsPage from '@/pages/SopsPage'
import AutomationsPage from '@/pages/admin/AutomationsPage'
import AiSettingsPage from '@/pages/admin/AiSettingsPage'
import NotificationsPage from '@/pages/admin/NotificationsPage'
import ProfilePage from '@/pages/admin/ProfilePage'
import HelpPage from '@/pages/HelpPage'
import SettingsPage from '@/pages/admin/SettingsPage'
import SetupPage from '@/pages/admin/SetupPage'
import PipelinePage from '@/pages/PipelinePage'
import TransactionsPage from '@/pages/TransactionsPage'
import LeadDetailPage from '@/pages/LeadDetailPage'
import LoginPage from '@/pages/LoginPage'
import WorkspacesPage from '@/pages/WorkspacesPage'
import { NotFound } from '@/pages/NotFound'
import { DesignPage } from '@/pages/dev/DesignPage'

const realPages: Record<string, React.JSX.Element> = {
  '/leaderboard': <LeaderboardPage />,
  '/my-kpis': <MyKpisPage />,
  '/reports': <ReportsPage />,
  '/activity': <ActivityPage />,
  '/inbox': <InboxPage />,
  '/dialer': <DialerPage />,
  '/buyer-blast': <BuyerBlastPage />,
  '/contracts': <ContractsPage />,
  '/tasks': <TasksPage />,
  '/contacts': <ContactsPage />,
  '/database': <DispoDatabasePage />,
  '/atlas-chat': <AtlasChatPage />,
  '/setup': <SetupPage />,
  '/help': <HelpPage />,
  '/settings': <Navigate to="/settings/business" replace />,
  '/settings/ai': <AiSettingsPage />,
  '/settings/notifications': <NotificationsPage />,
  '/settings/support': <SettingsPage forceTab="support" />,
  '/settings/refer': <Navigate to="/profile?s=refer" replace />,
  '/automations': <Navigate to="/automations/templates" replace />,
  '/sops': <SopsPage />,
  '/pipeline': <PipelinePage />,
  '/transactions': <TransactionsPage />,
}

const pageRoutes: RouteObject[] = allNavItems.map(({ to, label, icon }) => ({
  path: to,
  element: realPages[to] ?? <PlaceholderPage title={label} icon={icon} />,
}))

export const router = createBrowserRouter([
  // Public: sign-in and workspace choice. In demo mode (no backend) both redirect into the app.
  { path: '/login', element: <LoginPage /> },
  { path: '/workspaces', element: <WorkspacesPage /> },
  {
    // The app shell, behind sign-in when a backend is configured (RequireAuth).
    element: <RequireAuth />,
    children: [
      { index: true, element: <Navigate to="/leaderboard" replace /> },
      ...pageRoutes,
      { path: '/leads/:id', element: <LeadDetailPage /> },
      { path: '/sops/:id', element: <SopsPage /> },
      { path: '/profile', element: <ProfilePage /> },
      { path: '/settings/:tab', element: <SettingsPage /> },
      { path: '/automations/:tab', element: <AutomationsPage /> },
      { path: '/kpis', element: <Navigate to="/my-kpis" replace /> },
      { path: '/leo-chat', element: <Navigate to="/atlas-chat" replace /> },
      { path: '/contracts/templates/:id', element: <ContractTemplatePage /> },
      ...(import.meta.env.DEV ? [{ path: '/dev/design', element: <DesignPage /> }] : []),
      { path: '*', element: <NotFound /> },
    ],
  },
])
