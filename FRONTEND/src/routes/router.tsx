import { createBrowserRouter } from 'react-router-dom'
import { AppLayout } from '../components/layout/AppLayout'
import { PlaceholderPage } from '../components/shared/PlaceholderPage'
import { DashboardPage } from '../pages/dashboard/DashboardPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'transactions', element: <PlaceholderPage title="Transaksi" /> },
      { path: 'categories', element: <PlaceholderPage title="Kategori" /> },
      { path: 'reports', element: <PlaceholderPage title="Laporan" /> },
      { path: 'settings', element: <PlaceholderPage title="Pengaturan" /> },
    ],
  },
])
