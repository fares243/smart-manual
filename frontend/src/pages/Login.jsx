import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/components/ui/Toast'
import { BookOpen, Eye, EyeOff, Loader2, User, Briefcase } from 'lucide-react'

export default function Login() {
  const { login } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)

  const validate = () => {
    const newErrors = {}
    if (!email.trim()) newErrors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Invalid email format'
    if (!password) newErrors.password = 'Password is required'
    else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setIsLoading(true)
    try {
      await login(email, password)
      toast.success('Welcome back!')
      navigate('/manager') // Will be redirected by ProtectedRoute based on role
    } catch (err) {
      if (err.status === 401) {
        toast.error('Invalid email or password')
      } else {
        toast.error(err.message || 'Login failed. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const demoAccounts = [
    { email: 'manager@company.com', role: 'Manager', icon: Briefcase },
    { email: 'employee@company.com', role: 'Employee', icon: User },
  ]

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6" aria-label="Smart Manual Home">
            <BookOpen className="h-8 w-8 text-brand" />
            <span className="font-bold text-heading-1 text-ink">Smart Manual</span>
          </Link>
          <h1 className="text-heading-2 text-ink mb-2">Welcome back</h1>
          <p className="text-body text-muted">Sign in to access your manuals</p>
        </div>

        <Card className="animate-fade-up">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              error={errors.email}
              autoComplete="email"
              autoFocus
              fullWidth
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                error={errors.password}
                autoComplete="current-password"
                fullWidth
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-muted hover:text-ink transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                }
              />
            </div>

            <Button type="submit" fullWidth loading={isLoading} className="mt-2">
              {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-line">
            <p className="text-sm text-muted text-center mb-4">Demo Accounts (password: <code className="font-mono bg-surface-2 px-1.5 py-0.5 rounded">password123</code>)</p>
            <div className="space-y-2">
              {demoAccounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => {
                    setEmail(account.email)
                    setPassword('password123')
                    setErrors({})
                  }}
                  className="w-full flex items-center justify-center gap-3 p-3 bg-surface-2 border border-line rounded-input text-sm text-ink hover:bg-line transition-colors"
                >
                  <account.icon className="h-5 w-5" />
                  <span className="font-medium">{account.email}</span>
                  <Badge tone="neutral" size="sm">{account.role}</Badge>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-muted">
            Don't have an account? <Link to="/register" className="text-brand hover:underline font-medium">Register</Link>
          </p>
        </Card>
      </div>
    </div>
  )
}