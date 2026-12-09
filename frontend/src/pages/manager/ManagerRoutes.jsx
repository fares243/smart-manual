import { Navigate, Routes, Route } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Skeleton } from '@/components/ui/Skeleton'

const Dashboard = lazy(() => import('./Dashboard'))
const Manuals = lazy(() => import('./Manuals'))
const UploadWizard = lazy(() => import('./UploadWizard'))
const ManualEditor = lazy(() => import('./ManualEditor'))
const Employees = lazy(() => import('./Employees'))
const Analytics = lazy(() => import('./Analytics'))

const Loading = () => (
  <div className="container-narrow py-12">
    <Skeleton variant="card" count={3} />
  </div>
)

export function ManagerRoutes() {
  const { isManager, loading } = useAuth()

  if (loading) return <Loading />
  if (!isManager) return <Navigate to="/employee" replace />

  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="manuals" element={<Manuals />} />
        <Route path="manuals/new" element={<UploadWizard />} />
        <Route path="manuals/:id" element={<ManualEditor />} />
        <Route path="employees" element={<Employees />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="*" element={<Navigate to="/manager" replace />} />
      </Routes>
    </Suspense>
  )
}
