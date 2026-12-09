import { Navigate, Routes, Route } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Skeleton } from '@/components/ui/Skeleton'
import { MyManuals } from './MyManuals'
import { Reader } from './Reader'
import { Quiz } from './Quiz'
import { Certificate } from './Certificate'
import { Progress } from './Progress'
import { Certificates } from './Certificates'

const Loading = () => (
  <div className="container-narrow py-12">
    <Skeleton variant="card" count={3} />
  </div>
)

export function EmployeeRoutes() {
  const { isEmployee, loading } = useAuth()

  if (loading) return <Loading />
  if (!isEmployee) return <Navigate to="/manager" replace />

  return (
    <Routes>
      <Route index element={<MyManuals />} />
      <Route path="progress" element={<Progress />} />
      <Route path="certificates" element={<Certificates />} />
      <Route path="manuals/:id" element={<Reader />} />
      <Route path="manuals/:id/quiz/:sectionId" element={<Quiz />} />
      <Route path="manuals/:id/certificate" element={<Certificate />} />
      <Route path="*" element={<Navigate to="/employee" replace />} />
    </Routes>
  )
}
