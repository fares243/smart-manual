import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { BookOpen, Home, Search, RotateCcw } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-bg flex items-center justify-center p-4">
      <div className="text-center max-w-md animate-fade-up">
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-brand-soft mb-6">
            <Search className="h-12 w-12 text-brand" />
          </div>
          <h1 className="text-6xl font-bold text-ink mb-2">404</h1>
          <h2 className="text-heading-1 text-ink mb-4">Page Not Found</h2>
          <p className="text-body-lg text-muted mb-8">
            The page you're looking for doesn't exist or has been moved.
            Let's get you back on track.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/">
            <Button variant="primary" size="lg" className="gap-2">
              <Home className="h-5 w-5" />
              Go Home
            </Button>
          </Link>
          <Link to="/login">
            <Button variant="secondary" size="lg" className="gap-2">
              <RotateCcw className="h-5 w-5" />
              Sign In
            </Button>
          </Link>
        </div>

        <div className="mt-12 pt-8 border-t border-line">
          <p className="text-body-sm text-muted">
            If you think this is a mistake, <a href="mailto:support@smartmanual.app" className="text-brand hover:underline">contact support</a>
          </p>
        </div>
      </div>
    </div>
  )
}