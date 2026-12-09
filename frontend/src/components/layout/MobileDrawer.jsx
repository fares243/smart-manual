import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { NavLink, useLocation } from 'react-router-dom'
import { X, LayoutDashboard, FileText, Users, BarChart2, Upload, BookOpen, ChevronLeft, LogOut } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/contexts/AuthContext'

const managerNav = [
  { path: '/manager', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/manager/manuals', label: 'Manuals', icon: FileText },
  { path: '/manager/manuals/new', label: 'Upload PDF', icon: Upload },
  { path: '/manager/employees', label: 'Employees', icon: Users },
  { path: '/manager/analytics', label: 'Analytics', icon: BarChart2 },
]

const employeeNav = [
  { path: '/employee', label: 'My Manuals', icon: BookOpen },
]

export function MobileDrawer({ isOpen, onClose, role, collapsed, onToggleCollapse }) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navItems = role === 'manager' ? managerNav : employeeNav

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isOpen])

  if (!isOpen) return null

  const drawerContent = (
    <div className="fixed inset-0 z-drawer lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-up"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Panel */}
      <div className="absolute inset-y-0 left-0 w-[280px] max-w-full bg-surface border-r border-line shadow-hover animate-fade-up flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-line">
          <div className="flex items-center gap-2">
            <span className="font-bold text-heading-3 text-ink">Smart Manual</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3" aria-label="Mobile navigation">
          <ul className="space-y-1" role="list">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path ||
                (item.path !== '/manager' && item.path !== '/employee' && location.pathname.startsWith(item.path))

              return (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    onClick={onClose}
                    className={({ isActive }) => cn(
                      'flex items-center gap-3 px-3 py-3 rounded-input',
                      'transition-colors duration-fast',
                      isActive
                        ? 'bg-brand-soft text-brand-strong'
                        : 'text-muted hover:text-ink hover:bg-surface-2'
                    )}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <item.icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                    <span className="font-medium">{item.label}</span>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* User Card */}
        <div className="p-3 border-t border-line">
          <div className="flex items-center gap-3 mb-3">
            <Avatar name={user?.name} size="md" status="online" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-ink truncate">{user?.name}</p>
              <p className="text-xs text-muted capitalize">{user?.role}</p>
            </div>
          </div>
          <Button
            variant="secondary"
            fullWidth
            onClick={() => { onClose(); logout(); }}
            leftIcon={<LogOut className="h-4 w-4" />}
          >
            Sign out
          </Button>
        </div>
      </div>
    </div>
  )

  return createPortal(drawerContent, document.body)
}