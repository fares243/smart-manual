import { Suspense, lazy } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { ToastProvider } from './components/ui/Toast'
import { AppShell } from './components/layout/AppShell'
import { ErrorBoundary } from './components/ErrorBoundary'
import { Skeleton } from './components/ui/Skeleton'

// Public pages
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import NotFound from './pages/NotFound'

// Route entry points
import { ManagerRoutes } from './pages/manager/ManagerRoutes'
import { EmployeeRoutes } from './pages/employee/EmployeeRoutes'
import { FocusMode } from './pages/employee/FocusMode'

// Loading fallback
function PageLoading() {
  return (
    <div className="container-narrow py-12">
      <Skeleton variant="card" count={3} />
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Protected Route with Role Guard                                           */
/* -------------------------------------------------------------------------- */
function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <PageLoading />
  }

  if (!user) {
    // Store intended destination for post-login redirect
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Wrong role — redirect to own home
    const home = user.role === 'manager' ? '/manager' : '/employee'
    return <Navigate to={home} replace />
  }

  return children
}

/* -------------------------------------------------------------------------- */
/* Layout Routes                                                              */
/* -------------------------------------------------------------------------- */
function ManagerRoutesWrapper() {
  return (
    <ProtectedRoute allowedRoles={['manager']}>
      <AppShell>
        <ManagerRoutes />
      </AppShell>
    </ProtectedRoute>
  )
}

function EmployeeRoutesWrapper() {
  return (
    <ProtectedRoute allowedRoles={['employee']}>
      <AppShell>
        <EmployeeRoutes />
      </AppShell>
    </ProtectedRoute>
  )
}

/* -------------------------------------------------------------------------- */
/* Main App                                                                   */
/* -------------------------------------------------------------------------- */
function AppContent() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes - top-level so /login and /register work */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Manager routes */}
        <Route path="/manager/*" element={<ManagerRoutesWrapper />} />

        {/* Focus Mode is immersive: no app shell */}
        <Route
          path="/employee/manuals/:id/focus"
          element={<ProtectedRoute allowedRoles={['employee']}><FocusMode /></ProtectedRoute>}
        />
        <Route
          path="/employee/manuals/:id/focus/:sectionId"
          element={<ProtectedRoute allowedRoles={['employee']}><FocusMode /></ProtectedRoute>}
        />

        {/* Protected Employee routes */}
        <Route path="/employee/*" element={<EmployeeRoutesWrapper />} />

        {/* 404 fallback */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider position="top-right">
            <AppContent />
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}