import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { TransactionsPage } from '../pages/transactions/TransactionsPage'
import { CategoriesPage } from '../pages/categories/CategoriesPage'
import { BudgetsPage } from '../pages/budgets/BudgetsPage'
import { ReportsPage } from '../pages/reports/ReportsPage'
import { SettingsPage } from '../pages/settings/SettingsPage'
import { AuthPage } from '../pages/auth/AuthPage'
import { AcceptInvitationPage } from '../pages/auth/AcceptInvitationPage'
import { BusinessOnboardingPage } from '../pages/auth/BusinessOnboardingPage'
import { RequireAuth, RequireBusiness } from './guards'

export const router = createBrowserRouter([
  { path: '/login', element: <AuthPage /> },
  { path: '/register', element: <AuthPage register /> },
  {
    path: '/',
    element: <RequireAuth />,
    children: [
      { path: 'onboarding', element: <BusinessOnboardingPage /> },
      { path: 'invitations/accept', element: <AcceptInvitationPage /> },
      {
        element: <RequireBusiness />,
        children: [{
          element: <AppLayout />,
          children: [
            { index: true, element: <DashboardPage /> },
            { path: 'transactions', element: <TransactionsPage /> },
            { path: 'transactions/new', element: <TransactionsPage /> },
            { path: 'categories', element: <CategoriesPage /> },
            { path: 'reports', element: <ReportsPage /> },
            { path: 'budgets', element: <BudgetsPage /> },
            { path: 'settings', element: <SettingsPage /> },
          ],
        }],
      },
    ],
  },
])
