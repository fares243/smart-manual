import { NavLink, Link, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import {
  LayoutDashboard,
  FileText,
  Users,
  BarChart2,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Zap,
  BookOpen,
  UserPlus,
  Upload,
  FolderOpen,
  BarChart3,
  Award,
} from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'

const managerNav = [
  { path: '/manager', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/manager/manuals', label: 'Manuals', icon: FileText },
  { path: '/manager/manuals/new', label: 'Upload PDF', icon: Upload },
  { path: '/manager/employees', label: 'Employees', icon: Users },
  { path: '/manager/analytics', label: 'Analytics', icon: BarChart2 },
]

const employeeNav = [
  { path: '/employee', label: 'My Manuals', icon: BookOpen },
  { path: '/employee/progress', label: 'My Progress', icon: BarChart3 },
  { path: '/employee/certificates', label: 'Certificates', icon: Award },
]

export function Sidebar({ role, collapsed, onToggleCollapse }) {
  const { user, logout } = useAuth()
  const [focusStats, setFocusStats] = useState({ best: 0, fastest: null })

  useEffect(() => {
    if (role !== 'employee') return undefined
    const read = () => {
      let best = 0
      let fastest = null
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (!key) continue
        if (key.startsWith('focus:streak:')) {
          try {
            const v = JSON.parse(localStorage.getItem(key) || '{}')
            best = Math.max(best, v.best || 0)
          } catch { /* ignore */ }
        }
        if (key.startsWith('focus:bestTime:')) {
          const n = parseInt(localStorage.getItem(key) || '', 10)
          if (!Number.isNaN(n) && (fastest === null || n < fastest)) fastest = n
        }
      }
      setFocusStats({ best, fastest })
    }
    read()
    window.addEventListener('focus', read)
    return () => window.removeEventListener('focus', read)
  }, [role])
  const location = useLocation()

  const navItems = role === 'manager' ? managerNav : employeeNav

  return (
    <div className="flex flex-col h-full bg-surface border-r border-line">
      {/* Brand */}
      <div className={cn(
        'flex items-center justify-between h-16 px-4 border-b border-line',
        'transition-all duration-300',
        collapsed && 'justify-center px-0'
      )}>
        {!collapsed && (
          <NavLink to={role === 'manager' ? '/manager' : '/employee'} className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-brand" aria-hidden="true" />
            <span className="font-bold text-heading-3 text-ink">Smart Manual</span>
          </NavLink>
        )}
        {collapsed && (
          <NavLink to={role === 'manager' ? '/manager' : '/employee'} className="p-2" aria-label="Smart Manual">
            <BookOpen className="h-6 w-6 text-brand" aria-hidden="true" />
          </NavLink>
        )}

        <Tooltip content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} position="right">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onToggleCollapse(!collapsed)}
            className={cn(collapsed && 'ml-auto')}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
          </Button>
        </Tooltip>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2" aria-label="Main navigation">
        <ul className="space-y-1" role="list">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path ||
              (item.path !== '/manager' && item.path !== '/employee' && location.pathname.startsWith(item.path))

            return (
              <li key={item.path}>
                <Tooltip content={item.label} position="right" delay={300} disabled={!collapsed}>
                  <NavLink
                    to={item.path}
                    end={item.path === '/manager' || item.path === '/employee'}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-input',
                      'transition-colors duration-fast',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2',
                      isActive
                        ? 'bg-brand-soft text-brand-strong'
                        : 'text-muted hover:text-ink hover:bg-surface-2',
                      collapsed && 'justify-center px-2'
                    )}
                    aria-current={isActive ? 'page' : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    <item.icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                    {!collapsed && <span className="font-medium truncate">{item.label}</span>}
                  </NavLink>
                </Tooltip>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Focus stats (employees) */}
      {role === 'employee' && !collapsed && (
        <div className="px-3 pb-3">
          <div className="rounded-input border border-line bg-surface-2/70 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Zap className="h-3.5 w-3.5 text-brand" />
              Focus mode
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-muted">
              <span>Best streak</span>
              <span className="font-semibold text-ink">{focusStats.best}</span>
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-muted">
              <span>Fastest sprint</span>
              <span className="font-semibold text-ink">
                {focusStats.fastest ? `${focusStats.fastest}s` : '—'}
              </span>
            </div>
            <Link
              to="/employee"
              className="mt-2 block rounded-input bg-brand/10 px-2 py-1.5 text-center text-xs font-medium text-brand hover:bg-brand/15 transition-colors"
            >
              Start a sprint
            </Link>
          </div>
        </div>
      )}

      {/* User Card & Logout */}
      <div className={cn(
        'p-4 border-t border-line',
        'transition-all duration-300',
        collapsed && 'px-2'
      )}>
        {!collapsed ? (
          <div className="flex items-center gap-3">
            <Avatar name={user?.name} size="md" status="online" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-ink truncate">{user?.name}</p>
              <p className="text-xs text-muted capitalize">{user?.role}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="flex-shrink-0"
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Tooltip content="Log out" position="left">
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="w-full justify-center"
              aria-label="Log out"
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </Tooltip>
        )}
      </div>
    </div>
  )
}