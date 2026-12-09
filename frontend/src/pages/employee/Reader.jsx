import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import confetti from 'canvas-confetti'
import {
  BookOpen, Lock, CheckCircle2, Search, ChevronLeft, ChevronRight,
  Clock, AlertCircle, Award, FileSignature, ArrowRight, Menu, Zap
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { Modal } from '@/components/ui/Modal'
import { Checkbox } from '@/components/ui/Checkbox'
import { sectionsApi, progressApi, manualsApi, quizzesApi } from '@/services/api'
import { cn, formatDuration } from '@/lib/utils'

function KeyPointsCallout({ points }) {
  if (!points || points.length === 0) return null
  return (
    <div className="my-6 p-5 rounded-card border border-brand-soft/50 bg-brand-soft/30">
      <div className="flex items-center gap-2 mb-3">
        <AlertCircle className="h-5 w-5 text-brand-strong" aria-hidden="true" />
        <h4 className="text-heading-3 font-semibold text-brand-strong">Key Points</h4>
      </div>
      <ul className="space-y-2">
        {points.map((pt, i) => (
          <li key={i} className="flex items-start gap-2 text-body text-ink">
            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand flex-shrink-0" aria-hidden="true" />
            <span>{pt}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SectionTOC({ sections, progress, currentSectionId, onNavigate, expandedSectionId }) {
  const passedSectionIds = new Set(progress.filter(p => p.isPassed).map(p => p.sectionId))

  return (
    <nav className="space-y-1" aria-label="Table of contents">
      {sections.map((section, idx) => {
        const isPassed = passedSectionIds.has(section.id)
        const isLocked = idx > 0 && !passedSectionIds.has(sections[idx - 1].id)
        const isCurrent = section.id === currentSectionId
        const isExpanded = expandedSectionId === section.id

        return (
          <button
            key={section.id}
            type="button"
            onClick={() => onNavigate(section, isLocked)}
            disabled={isLocked}
            className={cn(
              'w-full text-left px-3 py-2.5 rounded-input transition-all duration-fast group',
              'flex items-center gap-2.5',
              isCurrent && 'bg-brand/10 text-brand-strong',
              !isCurrent && !isLocked && 'hover:bg-surface-2 text-ink',
              isLocked && 'opacity-50 cursor-not-allowed text-muted'
            )}
          >
            <span className={cn(
              'flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold',
              isPassed && 'bg-brand text-white',
              isCurrent && !isPassed && 'bg-brand text-white',
              !isPassed && !isCurrent && !isLocked && 'bg-surface-2 text-muted border border-line',
              isLocked && 'bg-surface-2 text-muted border border-line'
            )}>
              {isPassed ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
            </span>
            <span className="flex-1 min-w-0 truncate text-sm">
              {section.title}
            </span>
            {isLocked && <Lock className="h-3.5 w-3.5 text-muted flex-shrink-0" aria-hidden="true" />}
          </button>
        )
      })}
    </nav>
  )
}

function SearchDropdown({ results, onSelect, onClose }) {
  if (!results || results.length === 0) {
    return (
      <div className="absolute top-full left-0 right-0 mt-2 bg-surface rounded-card border border-line shadow-card p-4 z-50">
        <p className="text-sm text-muted text-center">No matches found</p>
      </div>
    )
  }

  return (
    <div className="absolute top-full left-0 right-0 mt-2 bg-surface rounded-card border border-line shadow-card max-h-64 overflow-auto z-50">
      <ul className="py-2">
        {results.map((r) => (
          <li key={r.sectionId}>
            <button
              type="button"
              onClick={() => onSelect(r)}
              className="w-full text-left px-4 py-2.5 hover:bg-surface-2 transition-colors"
            >
              <p className="text-sm font-medium text-ink">Section {r.sectionNumber}: {r.title}</p>
              <p className="text-xs text-muted mt-1 line-clamp-2">{r.snippet}</p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Reader() {
  const { id: manualId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const lastLockToastAt = useRef(0)

  const [manual, setManual] = useState(null)
  const [sections, setSections] = useState([])
  const [progress, setProgress] = useState([])
  const [currentSection, setCurrentSection] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [showSearch, setShowSearch] = useState(false)
  const [showAckModal, setShowAckModal] = useState(false)
  const [ackName, setAckName] = useState('')
  const [ackChecked, setAckChecked] = useState(false)
  const [acknowledged, setAcknowledged] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const contentRef = useRef(null)

  // Load manual, sections, progress
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const [manualData, sectionsData, progressData] = await Promise.all([
          manualsApi.get(manualId).catch(() => null),
          sectionsApi.listByManual(manualId),
          progressApi.list(),
        ])

        if (!cancelled) {
          setManual(manualData)
          setSections(sectionsData || [])
          setProgress(progressData?.progress || [])
          setAcknowledged(progressData?.acknowledgments?.find(a => a.manualId === Number(manualId)) || null)

          // Default to first section
          if (sectionsData && sectionsData.length > 0) {
            setCurrentSection(sectionsData[0])
          }
          setLoading(false)
        }
      } catch (e) {
        if (!cancelled) {
          setError(e.message || 'Failed to load manual')
          toast.error('Could not load manual')
          setLoading(false)
        }
      }
    }
    load()
    return () => { cancelled = true }
  }, [manualId, toast])

  // Search handler
  const handleSearch = useCallback(async (q) => {
    if (!q || q.length < 2) {
      setSearchResults(null)
      setShowSearch(false)
      return
    }
    try {
      const results = await sectionsApi.search(manualId, q)
      setSearchResults(results)
      setShowSearch(true)
    } catch {
      // ignore search errors
    }
  }, [manualId])

  // Handle section navigation
  const handleNavigate = useCallback((section, isLocked) => {
    if (isLocked) {
      const now = Date.now()
      if (now - lastLockToastAt.current > 2500) {
        toast.warning('Complete the previous section to unlock this one')
        lastLockToastAt.current = now
      }
      return
    }
    setCurrentSection(section)
    setShowSearch(false)
    setSearchQuery('')
    setSidebarOpen(false)
    contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [toast])

  // Handle search result selection
  const handleSearchSelect = useCallback((result) => {
    const section = sections.find(s => s.id === result.sectionId)
    if (section) {
      handleNavigate(section, false)
    }
  }, [sections, handleNavigate])

  // Acknowledge handler
  const handleAcknowledge = async () => {
    if (!ackName.trim()) {
      toast.error('Please type your full name')
      return
    }
    if (!ackChecked) {
      toast.error('Please confirm your acknowledgment')
      return
    }
    try {
      await progressApi.acknowledge(manualId, ackName.trim())
      setAcknowledged({ signature: ackName.trim(), signedAt: new Date().toISOString() })
      setShowAckModal(false)
      setAckName('')
      setAckChecked(false)
      toast.success('Manual acknowledged! Your certificate is ready.')
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } })
    } catch (e) {
      toast.error(e.message || 'Failed to acknowledge')
    }
  }

  if (loading) {
    return (
      <div className="flex gap-6">
        <div className="hidden lg:block w-72 flex-shrink-0">
          <Skeleton variant="card" count={4} />
        </div>
        <div className="flex-1 space-y-4">
          <Skeleton variant="title" />
          <Skeleton variant="text" count={8} />
        </div>
      </div>
    )
  }

  if (error || !manual || !sections || sections.length === 0) {
    return (
      <EmptyState
        icon="document"
        title="Manual not found"
        description="This manual may have been removed or is no longer available."
        action={
          <Button onClick={() => navigate('/employee')} leftIcon={<ArrowRight className="h-4 w-4" />}>
            Back to My Manuals
          </Button>
        }
      />
    )
  }

  const passedSectionIds = new Set(progress.filter(p => p.isPassed).map(p => p.sectionId))
  const currentIndex = sections.findIndex(s => s.id === currentSection?.id)
  const currentSectionPassed = currentSection && passedSectionIds.has(currentSection.id)
  const allSectionsPassed = sections.every(s => passedSectionIds.has(s.id))
  const prevSection = currentIndex > 0 ? sections[currentIndex - 1] : null
  const nextSection = currentIndex < sections.length - 1 ? sections[currentIndex + 1] : null
  const prevLocked = prevSection ? !passedSectionIds.has(prevSection.id) : false
  const nextLocked = nextSection ? !passedSectionIds.has(nextSection.id) : false

  const readingProgress = sections.length > 0
    ? Math.round((passedSectionIds.size / sections.length) * 100)
    : 0

  return (
    <div className="flex gap-6 relative">
      {/* Mobile TOC toggle */}
      <div className="lg:hidden mb-4">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          leftIcon={<Menu className="h-4 w-4" />}
        >
          {sidebarOpen ? 'Hide' : 'Show'} Contents
        </Button>
      </div>

      {/* Left TOC Sidebar */}
      <aside className={cn(
        'hidden lg:block w-72 flex-shrink-0',
        sidebarOpen && 'lg:block'
      )}>
        <div className="sticky top-6 space-y-4">
          <Card>
            <CardHeader className="pb-3 border-b border-line">
              <CardTitle className="text-sm font-semibold text-muted uppercase tracking-wide">
                Contents
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3">
              <SectionTOC
                sections={sections}
                progress={progress}
                currentSectionId={currentSection?.id}
                onNavigate={handleNavigate}
              />
            </CardContent>
          </Card>

          {/* Reading Progress */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted">Reading Progress</span>
                <span className="text-xs font-semibold text-ink">{readingProgress}%</span>
              </div>
              <ProgressBar value={readingProgress} size="sm" />
              <p className="text-xs text-muted mt-2">
                {passedSectionIds.size} of {sections.length} sections passed
              </p>
            </CardContent>
          </Card>
        </div>
      </aside>

      {/* Mobile drawer overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile TOC drawer */}
      <div className={cn(
        'fixed top-0 left-0 bottom-0 w-80 bg-surface z-50 p-6 overflow-auto transform transition-transform duration-300 lg:hidden',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-heading-3 font-semibold text-ink">Contents</h3>
          <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(false)}>
            Close
          </Button>
        </div>
        <SectionTOC
          sections={sections}
          progress={progress}
          currentSectionId={currentSection?.id}
          onNavigate={handleNavigate}
        />
      </div>

      {/* Main Content */}
      <main ref={contentRef} className="flex-1 min-w-0">
        {/* Search & Progress Bar */}
        <div className="sticky top-0 z-30 bg-bg/95 backdrop-blur-sm py-4 border-b border-line mb-6">
          <div className="relative">
            <Input
              placeholder="Search within manual..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                handleSearch(e.target.value)
              }}
              onFocus={() => searchQuery.length >= 2 && setShowSearch(true)}
              onBlur={() => setTimeout(() => setShowSearch(false), 150)}
              leftIcon={<Search className="h-4 w-4" />}
              className="max-w-md"
            />
            {showSearch && searchResults !== null && (
              <SearchDropdown
                results={searchResults}
                onSelect={handleSearchSelect}
                onClose={() => setShowSearch(false)}
              />
            )}
          </div>
          <div className="mt-3">
            <ProgressBar value={readingProgress} size="sm" />
          </div>
        </div>

        {currentSection && (
          <article className="prose-manual max-w-none">
            <header className="mb-8">
              <div className="flex items-center gap-3 mb-3">
                <Badge tone="neutral" size="sm">
                  Section {currentSection.sectionNumber || currentIndex + 1}
                </Badge>
                {currentSectionPassed && (
                  <Badge tone="success" size="sm" dot>
                    Passed
                  </Badge>
                )}
              </div>
              <h1 className="text-heading-2 font-bold text-ink mb-3">
                {currentSection.title}
              </h1>
              <div className="flex items-center gap-4 text-sm text-muted">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  {formatDuration(currentSection.estimatedMinutes)} read
                </span>
              </div>
            </header>

            <div className="text-ink">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {currentSection.content}
              </ReactMarkdown>
            </div>

            <KeyPointsCallout points={currentSection.keyPoints} />

            {/* Navigation & Quiz CTA */}
            <footer className="mt-10 pt-8 border-t border-line">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {prevSection ? (
                    <Button
                      variant="secondary"
                      onClick={() => handleNavigate(prevSection, prevLocked)}
                      leftIcon={<ChevronLeft className="h-4 w-4" />}
                    >
                      Previous
                    </Button>
                  ) : (
                    <span className="text-sm text-muted">First section</span>
                  )}
                  {nextSection ? (
                    <Button
                      variant="secondary"
                      onClick={() => handleNavigate(nextSection, nextLocked)}
                      rightIcon={<ChevronRight className="h-4 w-4" />}
                    >
                      Next
                    </Button>
                  ) : allSectionsPassed ? (
                    <Button
                      variant="primary"
                      onClick={() => setShowAckModal(true)}
                      leftIcon={<FileSignature className="h-4 w-4" />}
                    >
                      Acknowledge & Sign
                    </Button>
                  ) : null}
                </div>

                {!currentSectionPassed ? (
                  <>
                    <Link to={`/employee/manuals/${manualId}/focus/${currentSection.id}`}>
                      <Button
                        variant="secondary"
                        size="lg"
                        leftIcon={<Zap className="h-4 w-4" />}
                      >
                        Sprint this section
                      </Button>
                    </Link>
                    <Link to={`/employee/manuals/${manualId}/quiz/${currentSection.id}`}>
                      <Button
                        variant="primary"
                        size="lg"
                        leftIcon={<Award className="h-5 w-5" />}
                      >
                        Take Section Quiz
                      </Button>
                    </Link>
                  </>
                ) : (
                  <Badge tone="success" size="lg" dot>
                    <CheckCircle2 className="h-4 w-4" />
                    Section passed — ready for next
                  </Badge>
                )}
              </div>
            </footer>
          </article>
        )}
      </main>

      {/* Acknowledgment Modal */}
      <Modal
        isOpen={showAckModal}
        onClose={() => { setShowAckModal(false); setAckName(''); setAckChecked(false) }}
        title="Manual Acknowledgment"
        description="Please confirm you have read and understood this manual"
        size="md"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => { setShowAckModal(false); setAckName(''); setAckChecked(false) }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleAcknowledge}
              disabled={!ackName.trim() || !ackChecked}
            >
              Acknowledge
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-card bg-surface-2 border border-line">
            <p className="text-body text-ink">
              I confirm that I have read, understood, and agree to comply with all policies and procedures outlined in this manual.
            </p>
          </div>

          <Input
            label="Type your full name"
            placeholder="Full legal name"
            value={ackName}
            onChange={(e) => setAckName(e.target.value)}
          />

          <Checkbox
            label="I confirm this is my electronic signature"
            checked={ackChecked}
            onChange={(e) => setAckChecked(e.target.checked)}
          />
        </div>
      </Modal>
    </div>
  )
}