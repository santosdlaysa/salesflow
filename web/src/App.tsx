import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { RequireAuth, RequireRole } from './auth/guards'
import { AppLayout } from './components/layout/AppLayout'
import { AuditPage } from './pages/audit/AuditPage'
import { CategoriesPage } from './pages/categories/CategoriesPage'
import { CustomerDetailPage } from './pages/customers/CustomerDetailPage'
import { CustomersPage } from './pages/customers/CustomersPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ProductsPage } from './pages/products/ProductsPage'
import { NewSalePage } from './pages/sales/NewSalePage'
import { SaleDetailPage } from './pages/sales/SaleDetailPage'
import { SalesPage } from './pages/sales/SalesPage'
import { StockPage } from './pages/stock/StockPage'
import { UsersPage } from './pages/users/UsersPage'
import { useAuth } from './auth/useAuth'
import { LoadingState } from './components/ui/states'

// O Dashboard (e o recharts) é carregado sob demanda: o Seller nunca baixa esse código.
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })))

/** "/" mostra o Dashboard para Admin; Seller vai direto para Nova venda. */
function HomeRoute() {
  const { isAdmin } = useAuth()
  return isAdmin ? (
    <Suspense fallback={<LoadingState />}>
      <DashboardPage />
    </Suspense>
  ) : (
    <Navigate to="/sales/new" replace />
  )
}

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <HomeRoute /> },
          // Admin e Seller
          { path: 'products', element: <ProductsPage /> },
          { path: 'customers', element: <CustomersPage /> },
          { path: 'customers/:id', element: <CustomerDetailPage /> },
          { path: 'sales', element: <SalesPage /> },
          { path: 'sales/new', element: <NewSalePage /> },
          { path: 'sales/:id', element: <SaleDetailPage /> },
          // Somente Admin
          {
            element: <RequireRole roles={['Admin']} />,
            children: [
              { path: 'categories', element: <CategoriesPage /> },
              { path: 'stock', element: <StockPage /> },
              { path: 'audit', element: <AuditPage /> },
              { path: 'users', element: <UsersPage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])

export function App() {
  return <RouterProvider router={router} />
}
