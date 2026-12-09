import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { employeesApi } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageHeader } from '@/components/layout/PageHeader'
import { useToast } from '@/components/ui/Toast'
import { Search, Plus, UserPlus, Eye, ChevronRight, ChevronDown, Trash2, Edit, X, Users, Award, FileText, Clock } from 'lucide-react'
import { formatRelative, initials } from '@/lib/utils'

export default function Employees() {
  const navigate = useNavigate()
  const toast = useToast()

  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedEmp, setSelectedEmp] = useState(null)

  // Add employee form
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [formErrors, setFormErrors] = useState({})
  const [creating, setCreating] = useState(false)

  const load = async () => {
    try {
      const list = await employeesApi.list()
      setEmployees(list)
    } catch (e) {
      toast.error(e.message || 'Failed to load employees')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const validateForm = () => {
    const errors = {}
    if (!form.name.trim()) errors.name = 'Name is required'
    if (!form.email.trim()) errors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errors.email = 'Invalid email'
    if (!form.password) errors.password = 'Password is required'
    else if (form.password.length < 8) errors.password = 'Password must be at least 8 characters'
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!validateForm()) return
    try {
      setCreating(true)
      await employeesApi.create(form.name, form.email, form.password)
      toast.success('Employee created')
      setShowAdd(false)
      setForm({ name: '', email: '', password: '' })
      load()
    } catch (e) {
      toast.error(e.message || 'Create failed')
    } finally {
      setCreating(false)
    }
  }

  const openDrawer = (emp) => {
    setSelectedEmp(emp)
    setDrawerOpen(true)
  }

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="container-narrow py-8">
      <PageHeader
        title="Employees"
        subtitle="Manage your team — add employees, view progress, and track assignments."
        action={
          <Button variant="primary" leftIcon={<Plus />} onClick={() => setShowAdd(true)}>
            Add Employee
          </Button>
        }
      />

      {/* Toolbar */}
      <Card className="mb-6">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <Input
            placeholder="Search employees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search />}
            className="w-full sm:w-72"
          />
        </CardContent>
      </Card>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <EmployeeRowSkeleton key={i} />)}
        </div>
      ) : filtered.length ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full" role="table">
              <thead>
                <tr className="border-b border-line text-left text-sm text-muted">
                  <th className="p-4 font-medium">Employee</th>
                  <th className="p-4 font-medium hidden md:table-cell">Email</th>
                  <th className="p-4 font-medium hidden lg:table-cell">Assigned</th>
                  <th className="p-4 font-medium">Completion</th>
                  <th className="p-4 font-medium hidden md:table-cell">Last Activity</th>
                  <th className="p-4 font-medium w-24"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(emp => (
                  <EmployeeRow key={emp.id} emp={emp} onClick={() => openDrawer(emp)} />
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="py-12 text-center">
          <EmptyState
            title={search ? 'No matching employees' : 'No employees yet'}
            description={search ? 'Try a different search term.' : 'Add your first employee to start assigning manuals.'}
            icon="users"
            action={<Button variant="primary" leftIcon={<Plus />} onClick={() => setShowAdd(true)}>Add Employee</Button>}
          />
        </Card>
      )}

      {/* Add Employee Modal */}
      <Modal
        isOpen={showAdd}
        onClose={() => { setShowAdd(false); setForm({ name: '', email: '', password: '' }); setFormErrors({}) }}
        title="Add Employee"
        size="md"
        footer={
          <form onSubmit={handleCreate} className="w-full flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => { setShowAdd(false); setForm({ name: '', email: '', password: '' }); setFormErrors({}) }}>Cancel</Button>
            <Button type="submit" variant="primary" loading={creating}>Create</Button>
          </form>
        }
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={formErrors.name} placeholder="John Doe" autoFocus />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={formErrors.email} placeholder="john@company.com" />
          <Input label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={formErrors.password} hint="Minimum 8 characters" />
          <p className="text-body-sm text-muted">The employee will receive login credentials to access their assigned manuals.</p>
        </form>
      </Modal>

      {/* Detail Drawer */}
      <Modal
        isOpen={drawerOpen}
        onClose={() => { setDrawerOpen(false); setSelectedEmp(null) }}
        title={selectedEmp?.name}
        size="xl"
        className="max-w-3xl"
      >
        {selectedEmp && <EmployeeDetailDrawer employee={selectedEmp} />}
      </Modal>
    </div>
  )
}

function EmployeeRow({ emp, onClick }) {
  return (
    <tr className="border-b border-line/50 hover:bg-surface-2 cursor-pointer transition-colors" onClick={onClick}>
      <td className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-soft text-brand-strong flex items-center justify-center font-medium text-sm">
            {initials(emp.name)}
          </div>
          <div>
            <p className="font-medium text-ink">{emp.name}</p>
            <p className="text-body-sm text-muted">{emp.email}</p>
          </div>
        </div>
      </td>
      <td className="p-4 hidden md:table-cell text-body-sm text-muted">{emp.email}</td>
      <td className="p-4 hidden lg:table-cell">
        <Badge tone="neutral" size="sm">{emp.assignedCount || 0} manuals</Badge>
      </td>
      <td className="p-4">
        <div className="flex items-center gap-2">
          <Badge tone={emp.completionPct === 100 ? 'success' : 'info'} size="sm">{emp.completionPct || 0}%</Badge>
        </div>
      </td>
      <td className="p-4 hidden md:table-cell text-body-sm text-muted">{formatRelative(emp.lastActivity) || 'Never'}</td>
      <td className="p-4 text-right">
        <button className="p-2 text-muted hover:text-ink hover:bg-surface-2 rounded-input transition-colors" onClick={(e) => { e.stopPropagation(); onClick() }} aria-label="View details">
          <ChevronRight className="h-5 w-5" />
        </button>
      </td>
    </tr>
  )
}

function EmployeeRowSkeleton() {
  return (
    <div className="p-4 border-b border-line/50">
      <div className="flex items-center gap-3">
        <Skeleton variant="avatar" width="40" height="40" />
        <div className="flex-1 space-y-2">
          <Skeleton variant="text" width="40%" />
          <Skeleton variant="text" width="60%" />
        </div>
        <Skeleton variant="text" width="80px" />
      </div>
    </div>
  )
}

function EmployeeDetailDrawer({ employee }) {
  // Backend /employees only returns assignedCount, completionPct, etc.
  // It does NOT return assignedManuals array. Show summary instead.
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-brand-soft text-brand-strong flex items-center justify-center font-medium text-lg">
            {initials(employee.name)}
          </div>
          <div>
            <h3 className="text-heading-3 text-ink">{employee.name}</h3>
            <p className="text-body text-muted">{employee.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone={employee.completionPct === 100 ? 'success' : 'info'} size="md">{employee.completionPct || 0}% Complete</Badge>
        </div>
      </div>

      <div className="border-t border-line pt-6">
        <h4 className="font-medium text-ink mb-4">Progress Summary</h4>
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-heading-2 text-ink font-bold">{employee.assignedCount || 0}</p>
              <p className="text-body-sm text-muted">Manuals Assigned</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-heading-2 text-ink font-bold">{employee.completedSections || 0} / {employee.totalSections || 0}</p>
              <p className="text-body-sm text-muted">Sections Completed</p>
            </CardContent>
          </Card>
        </div>
        <p className="text-body-sm text-muted mt-4">For detailed per-manual progress, view the Analytics page.</p>
      </div>
    </div>
  )
}