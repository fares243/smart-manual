import { cn } from '@/lib/utils'
import { useTheme } from '@/contexts/ThemeContext'
import { useAuth } from '@/contexts/AuthContext'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Tooltip } from '@/components/ui/Tooltip'
import { Menu, Sun, Moon, Search, Bell, ChevronDown, LogOut } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'

export function Topbar({ onMenuClick, sidebarCollapsed }) {
  const { theme, resolvedTheme, toggleTheme } = useTheme()
  const { user, logout } = useAuth()
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const userMenuRef = useRef(null)

  // Close user menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false)
      }
    }
    if (showUserMenu) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showUserMenu])

  return (
    <header className={cn(
      'fixed top-0 left-0 right-0 z-20 h-16 bg-surface/80 backdrop-blur-sm border-b border-line',
      'transition-all duration-300',
      sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-[264px]'
    )}>
      <div className="h-full px-4 lg:px-6 flex items-center justify-between gap-4">
        {/* Left: Menu button + Page title (slot) */}
        <div className="flex items-center gap-4 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={onMenuClick}
            className="lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Page title slot - children can be passed via props or context */}
          <div className="hidden lg:block" />
        </div>

        {/* Center: spacer */}
        <div className="hidden lg:block lg:flex-1" />

        {/* Right: Theme toggle, Notifications, User menu */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Theme Toggle */}
          <Tooltip content={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} position="bottom">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {resolvedTheme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </Tooltip>

          {/* User Menu */}
          <div className="relative" ref={userMenuRef}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="gap-2"
              aria-expanded={showUserMenu}
              aria-haspopup="true"
            >
              <Avatar name={user?.name} size="sm" status="online" />
              {!sidebarCollapsed && <span className="hidden sm:block font-medium text-ink whitespace-nowrap">{user?.name}</span>}
              <ChevronDown className="h-4 w-4 text-muted" />
            </Button>

            {showUserMenu && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-surface rounded-card shadow-hover border border-line py-2 animate-fade-up">
                <div className="px-3 py-2 border-b border-line">
                  <p className="font-medium text-ink">{user?.name}</p>
                  <p className="text-xs text-muted capitalize">{user?.role}</p>
                </div>
                <button
                  onClick={() => { setShowUserMenu(false); logout(); }}
                  className="w-full px-3 py-2 text-left text-sm text-danger hover:bg-surface-2 flex items-center gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}