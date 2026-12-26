import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from 'react-router'
import { ApiError } from './api/client'
import { Layout } from './components/Layout'
import { RequireAuth } from './components/RequireAuth'
import { AuthProvider } from './context/AuthProvider'
import { CartProvider } from './context/CartProvider'
import { ToastProvider } from './context/ToastProvider'
import { AdminBrandsPage } from './pages/admin/AdminBrandsPage'
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage'
import { AdminLayout } from './pages/admin/AdminLayout'
import { AdminCustomerDetailPage } from './pages/admin/customers/AdminCustomerDetailPage'
import { AdminCustomersPage } from './pages/admin/customers/AdminCustomersPage'
import { AdminDashboardPage } from './pages/admin/dashboard/AdminDashboardPage'
import { AiInsightsPage } from './pages/admin/insights/AiInsightsPage'
import { AdminOrderDetailPage } from './pages/admin/orders/AdminOrderDetailPage'
import { AdminOrdersPage } from './pages/admin/orders/AdminOrdersPage'
import { AdminProductsPage } from './pages/admin/products/AdminProductsPage'
import { ProductFormPage } from './pages/admin/products/ProductFormPage'
import { AdminPromotionsPage } from './pages/admin/promotions/AdminPromotionsPage'
import { AdminReviewsPage } from './pages/admin/reviews/AdminReviewsPage'
import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { CartPage } from './pages/cart/CartPage'
import { CheckoutPage } from './pages/checkout/CheckoutPage'
import { FavoritesPage } from './pages/favorites/FavoritesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { MyOrdersPage } from './pages/orders/MyOrdersPage'
import { OrderDetailPage } from './pages/orders/OrderDetailPage'
import { ProfilePage } from './pages/profile/ProfilePage'
import { ProductDetailPage } from './pages/products/ProductDetailPage'
import { ProductListPage } from './pages/products/ProductListPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // 4xx answers will not change on retry; only retry network and server errors.
      retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
    },
  },
})

const router = createBrowserRouter([
  {
    // Above both layouts, so a toast survives moving between the storefront and the admin area.
    element: <ToastProvider><Outlet /></ToastProvider>,
    children: [
      {
        element: <Layout />,
        children: [
          { index: true, element: <ProductListPage /> },
          { path: 'products/:slug', element: <ProductDetailPage /> },
          { path: 'cart', element: <CartPage /> },
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
          { path: 'checkout', element: <RequireAuth><CheckoutPage /></RequireAuth> },
          { path: 'favorites', element: <RequireAuth><FavoritesPage /></RequireAuth> },
          { path: 'profile', element: <RequireAuth><ProfilePage /></RequireAuth> },
          { path: 'orders', element: <RequireAuth><MyOrdersPage /></RequireAuth> },
          { path: 'orders/:id', element: <RequireAuth><OrderDetailPage /></RequireAuth> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        path: 'admin',
        element: <RequireAuth role="Admin"><AdminLayout /></RequireAuth>,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: 'dashboard', element: <AdminDashboardPage /> },
          { path: 'ai-insights', element: <AiInsightsPage /> },
          { path: 'products', element: <AdminProductsPage /> },
          { path: 'products/new', element: <ProductFormPage /> },
          { path: 'products/:id', element: <ProductFormPage /> },
          { path: 'brands', element: <AdminBrandsPage /> },
          { path: 'categories', element: <AdminCategoriesPage /> },
          { path: 'orders', element: <AdminOrdersPage /> },
          { path: 'orders/:id', element: <AdminOrderDetailPage /> },
          { path: 'customers', element: <AdminCustomersPage /> },
          { path: 'customers/:id', element: <AdminCustomerDetailPage /> },
          { path: 'promotions', element: <AdminPromotionsPage /> },
          { path: 'reviews', element: <AdminReviewsPage /> },
          { path: 'profile', element: <ProfilePage /> },
        ],
      },
    ],
  },
])

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartProvider>
          <RouterProvider router={router} />
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
