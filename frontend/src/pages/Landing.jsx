import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { ArrowRight, CheckCircle, Zap, Shield, Users, BookOpen, Sparkles } from 'lucide-react'

const features = [
  {
    icon: Zap,
    title: 'AI-Powered Generation',
    description: 'Upload any PDF employee manual and watch AI extract, structure, and generate quizzes automatically.',
  },
  {
    icon: BookOpen,
    title: 'Interactive Reading',
    description: 'Employees read section by section with progress tracking — each section unlocks only after passing its quiz.',
  },
  {
    icon: Shield,
    title: 'Compliance Ready',
    description: 'E-signatures, completion certificates, and detailed analytics for audit trails and HR compliance.',
  },
  {
    icon: Users,
    title: 'Role-Based Access',
    description: 'Separate dashboards for managers (create, assign, monitor) and employees (learn, confirm, certify).',
  },
  {
    icon: Sparkles,
    title: 'Premium Experience',
    description: 'Dark/light themes, smooth animations, accessible UI, and responsive design that works everywhere.',
  },
  {
    icon: CheckCircle,
    title: 'Instant Feedback',
    description: 'Quizzes provide immediate explanations on every answer — learning happens in real time.',
  },
]

const steps = [
  { number: '01', title: 'Upload PDF', description: 'Drag & drop your employee manual PDF. Our AI extracts and analyzes the content.' },
  { number: '02', title: 'Review & Edit', description: 'Review AI-generated sections and quizzes. Make edits or regenerate with one click.' },
  { number: '03', title: 'Publish & Assign', description: 'Publish the manual and assign to employees individually or in bulk.' },
  { number: '04', title: 'Track Completion', description: 'Monitor progress, quiz scores, and e-signatures in real-time dashboards.' },
]

export default function Landing() {
  return (
    <div className="min-h-screen bg-bg">
      {/* Animated background mesh */}
      <div className="fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] rounded-full bg-brand-soft/50 blur-[150px] animate-float" style={{ animationDelay: '0s' }} />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full bg-brand/10 blur-[150px] animate-float" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-brand/5 blur-[100px] animate-float" style={{ animationDelay: '2s' }} />
      </div>

      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-40 bg-bg/80 backdrop-blur-sm border-b border-line">
        <div className="container-narrow h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" aria-label="Smart Manual Home">
            <BookOpen className="h-7 w-7 text-brand" />
            <span className="font-bold text-heading-3 text-ink">Smart Manual</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm font-medium text-muted hover:text-ink transition-colors">Sign in</Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 px-4">
        <div className="container-narrow max-w-5xl">
          <div className="text-center max-w-3xl mx-auto">
            <Badge tone="success" className="mb-6 animate-fade-up">New: AI Quiz Generation + PDF Upload</Badge>
            <h1 className="text-heading-1 font-bold text-ink mb-6 animate-fade-up stagger-1">
              Transform Static PDFs into <span className="text-brand">Interactive Learning</span>
            </h1>
            <p className="text-body-lg text-muted mb-8 animate-fade-up stagger-2">
              Upload any employee manual PDF. AI structures it into readable sections, generates quizzes,
              and tracks every employee's progress with e-signatures and certificates.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-up stagger-3">
              <Link to="/login">
                <Button size="lg" className="w-full sm:w-auto gap-2">
                  Open the demo
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link to="#how-it-works">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  See how it works
                </Button>
              </Link>
            </div>
          </div>

          {/* Product Mockup */}
          <div className="mt-16 relative animate-fade-up stagger-4">
            <div className="bg-surface rounded-card shadow-hover border border-line overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 bg-surface-2 border-b border-line">
                <div className="w-3 h-3 rounded-full bg-danger" />
                <div className="w-3 h-3 rounded-full bg-warn" />
                <div className="w-3 h-3 rounded-full bg-green-500" />
              </div>
              <div className="p-8 lg:p-12">
                <div className="grid lg:grid-cols-3 gap-8 items-center">
                  <div className="lg:col-span-2 space-y-6">
                    <div>
                      <h3 className="text-heading-2 text-ink mb-2">Workplace Safety Manual</h3>
                      <p className="text-body text-muted">Last updated 2 hours ago • 12 sections • 8 quizzes</p>
                    </div>
                    <div className="space-y-3">
                      {['Emergency Procedures', 'Fire Safety Protocols', 'First Aid Guidelines', 'Equipment Handling', 'Incident Reporting'].map((section, i) => (
                        <div key={i} className="flex items-center justify-between p-4 bg-surface-2 rounded-input border border-line">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-brand-soft flex items-center justify-center">
                              <CheckCircle className="h-4 w-4 text-brand" />
                            </div>
                            <span className="font-medium text-ink">{section}</span>
                          </div>
                          <Badge tone="success" size="sm">Passed</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-brand-soft rounded-card p-6 text-center">
                    <ProgressRing value={80} size={140} strokeWidth={10} color="brand" showValue>
                      <span className="text-body-sm text-muted">Overall Progress</span>
                    </ProgressRing>
                    <p className="mt-4 text-heading-3 font-bold text-ink">80%</p>
                    <p className="text-body-sm text-muted">4 of 5 sections complete</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="py-16 px-4 border-y border-line">
        <div className="container-narrow">
          <div className="flex flex-wrap items-center justify-center gap-8 text-muted font-medium">
            <span>Trusted by teams at</span>
            <span className="font-bold text-ink">Acme Corp</span>
            <span className="font-bold text-ink">Globex</span>
            <span className="font-bold text-ink">Initech</span>
            <span className="font-bold text-ink">Wayne Enterprises</span>
            <span className="font-bold text-ink">Stark Industries</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-4">
        <div className="container-narrow">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-heading-1 text-ink mb-4">Everything You Need for <span className="text-brand">Effective Onboarding</span></h2>
            <p className="text-body-lg text-muted">From PDF upload to certified completion — one platform, zero friction.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <Card key={feature.title} hover className="animate-fade-up" style={{ animationDelay: `${i * 100}ms` }}>
                <div className="w-12 h-12 rounded-input bg-brand-soft flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-brand" />
                </div>
                <h3 className="text-heading-3 text-ink mb-2">{feature.title}</h3>
                <p className="text-body text-muted">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 px-4 bg-surface-2/50">
        <div className="container-narrow">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-heading-1 text-ink mb-4">From PDF to <span className="text-brand">Certified Employee</span> in 4 Steps</h2>
            <p className="text-body-lg text-muted">No complex setup. Upload, review, assign, track.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, i) => (
              <div key={step.number} className="relative animate-fade-up" style={{ animationDelay: `${i * 150}ms` }}>
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-brand-soft flex items-center justify-center mx-auto mb-4 text-heading-1 font-bold text-brand">
                    {step.number}
                  </div>
                  <h3 className="text-heading-3 text-ink mb-2">{step.title}</h3>
                  <p className="text-body text-muted">{step.description}</p>
                </div>
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 right-[-50%] w-full h-0.5 bg-line" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4">
        <div className="container-narrow">
          <div className="bg-brand rounded-card p-8 lg:p-16 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-brand-strong/10" aria-hidden="true" />
            <div className="relative max-w-2xl mx-auto">
              <h2 className="text-heading-1 text-white mb-4">Ready to Transform Your Onboarding?</h2>
              <p className="text-body-lg text-white/80 mb-8">Join hundreds of teams using Smart Manual for compliant, engaging employee training.</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link to="/register">
                  <Button size="lg" variant="secondary" className="w-full sm:w-auto bg-white text-brand hover:bg-white/90 gap-2">
                    Create an account
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
                <Link to="/login">
                  <Button size="lg" variant="ghost" className="w-full sm:w-auto text-white hover:bg-white/10 border-white/20">
                    Use a demo account
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 border-t border-line bg-surface">
        <div className="container-narrow">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div className="md:col-span-2">
              <Link to="/" className="flex items-center gap-2 mb-4" aria-label="Smart Manual Home">
                <BookOpen className="h-7 w-7 text-brand" />
                <span className="font-bold text-heading-3 text-ink">Smart Manual</span>
              </Link>
              <p className="text-body text-muted max-w-sm">The modern platform for interactive employee manuals, AI-powered quizzes, and compliance tracking.</p>
            </div>
            <div>
              <h4 className="font-medium text-ink mb-3">Product</h4>
              <ul className="space-y-2 text-body text-muted">
                <li><Link to="/login" className="hover:text-ink transition-colors">Manager Dashboard</Link></li>
                <li><Link to="/login" className="hover:text-ink transition-colors">Employee Portal</Link></li>
                <li><Link to="/login" className="hover:text-ink transition-colors">AI Quiz Generation</Link></li>
                <li><Link to="/login" className="hover:text-ink transition-colors">Analytics & Reports</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-line flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-body-sm text-muted">© 2025 Smart Manual. Built for graduation project.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}