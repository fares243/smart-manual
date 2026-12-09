import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/components/ui/Toast'
import { BookOpen, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react'

export default function Register() {
  const { register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [isLoading, setIsLoading] = useState(false)

  const validate = () => {
    const newErrors = {}
    if (!form.name.trim()) newErrors.name = 'Full name is required'
    else if (form.name.trim().length < 2) newErrors.name = 'Name must be at least 2 characters'
    if (!form.email.trim()) newErrors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = 'Invalid email format'
    if (!form.password) newErrors.password = 'Password is required'
    else if (form.password.length < 8) newErrors.password = 'Password must be at least 8 characters'
    else if (!/[A-Z]/.test(form.password)) newErrors.password = 'Password must contain at least one uppercase letter'
    else if (!/[a-z]/.test(form.password)) newErrors.password = 'Password must contain at least one lowercase letter'
    else if (!/[0-9]/.test(form.password)) newErrors.password = 'Password must contain at least one number'
    if (form.password !== form.confirmPassword) newErrors.confirmPassword = 'Passwords do not match'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setIsLoading(true)
    try {
      await register(form.name, form.email, form.password)
      toast.success('Account created successfully!')
      navigate('/employee')
    } catch (err) {
      if (err.status === 400 && err.data?.message?.includes('email')) {
        setErrors({ email: 'This email is already registered' })
      } else {
        toast.error(err.message || 'Registration failed. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const passwordStrength = (() => {
    if (!form.password) return 0
    let strength = 0
    if (form.password.length >= 8) strength++
    if (/[A-Z]/.test(form.password)) strength++
    if (/[a-z]/.test(form.password)) strength++
    if (/[0-9]/.test(form.password)) strength++
    if (/[^A-Za-z0-9]/.test(form.password)) strength++
    return strength
  })()

  const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong']
  const strengthColors = ['danger', 'warn', 'info', 'success', 'success']

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6" aria-label="Smart Manual Home">
            <BookOpen className="h-8 w-8 text-brand" />
            <span className="font-bold text-heading-1 text-ink">Smart Manual</span>
          </Link>
          <h1 className="text-heading-2 text-ink mb-2">Create your account</h1>
          <p className="text-body text-muted">Join as an employee to access assigned manuals</p>
        </div>

        <Card className="animate-fade-up">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <Input
              label="Full Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="John Doe"
              error={errors.name}
              autoComplete="name"
              autoFocus
              fullWidth
            />

            <Input
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@company.com"
              error={errors.email}
              autoComplete="email"
              fullWidth
            />

            <div className="relative">
              <Input
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                error={errors.password}
                autoComplete="new-password"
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

            {form.password && (
              <div className="space-y-1.5">
                <div className="h-1.5 bg-surface-2 rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${(passwordStrength / 5) * 100}%`,
                      backgroundColor: `var(--${strengthColors[passwordStrength - 1] || 'danger'})`,
                    }}
                  />
                </div>
                <p className="text-xs text-muted">Strength: {strengthLabels[passwordStrength - 1] || 'Very Weak'}</p>
              </div>
            )}

            <Input
              label="Confirm Password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="••••••••"
              error={errors.confirmPassword}
              autoComplete="new-password"
              fullWidth
            />

            <div className="flex items-start gap-2">
              <input
                type="checkbox"
                id="terms"
                required
                className="mt-1 h-4 w-4 rounded border-line text-brand focus:ring-2 focus:ring-brand"
              />
              <label htmlFor="terms" className="text-sm text-muted">
                I agree to the <a href="#" className="text-brand hover:underline">Terms of Service</a> and <a href="#" className="text-brand hover:underline">Privacy Policy</a>
              </label>
            </div>

            <Button type="submit" fullWidth loading={isLoading} className="mt-2">
              {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Create Account'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account? <Link to="/login" className="text-brand hover:underline font-medium">Sign in</Link>
          </p>
        </Card>
      </div>
    </div>
  )
}