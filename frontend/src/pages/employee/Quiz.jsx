import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import confetti from 'canvas-confetti'
import {
  Award, CheckCircle2, XCircle, ChevronLeft, ChevronRight,
  RotateCcw, ArrowRight, AlertCircle, Sparkles
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { sectionsApi, quizzesApi, progressApi, manualsApi } from '@/services/api'
import { cn } from '@/lib/utils'

function QuestionCard({ question, index, selectedOption, onSelect, disabled, showResult, result }) {
  const isCorrect = result?.isCorrect
  const isUserCorrect = result && result.selectedOptionId === result.correctOptionId

  return (
    <Card className={cn(
      'transition-all duration-300',
      showResult && isCorrect && 'border-green-500/50 bg-green-50/50 dark:bg-green-900/10',
      showResult && !isCorrect && 'border-danger/50 bg-danger/10'
    )}>
      <CardContent className="p-6">
        <div className="flex items-start gap-3 mb-4">
          <span className={cn(
            'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold',
            showResult && isCorrect && 'bg-green-500 text-white',
            showResult && !isCorrect && 'bg-danger text-white',
            !showResult && 'bg-surface-2 text-ink'
          )}>
            {(showResult && isCorrect) ? <CheckCircle2 className="h-5 w-5" /> :
             (showResult && !isCorrect) ? <XCircle className="h-5 w-5" /> :
             (index ?? 0) + 1}
          </span>
          <h4 className="text-heading-3 font-medium text-ink flex-1">
            {question.questionText}
          </h4>
        </div>

        <div className="space-y-2.5">
          {question.options.map((opt) => {
            const isSelected = selectedOption === opt.id
            const isCorrectOption = result && opt.id === result.correctOptionId
            const showAsCorrect = showResult && isCorrectOption
            const showAsWrong = showResult && isSelected && !isCorrectOption

            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelect(opt.id)}
                className={cn(
                  'w-full text-left p-4 rounded-input border transition-all duration-fast',
                  'flex items-center gap-3',
                  !showResult && !isSelected && 'bg-surface border-line hover:bg-surface-2 hover:border-brand/50',
                  !showResult && isSelected && 'bg-brand/10 border-brand text-brand-strong',
                  showAsCorrect && 'bg-green-500/10 border-green-500 text-green-700 dark:text-green-400',
                  showAsWrong && 'bg-danger/10 border-danger text-danger',
                  showResult && !showAsCorrect && !showAsWrong && 'bg-surface border-line opacity-50',
                  disabled && 'cursor-not-allowed'
                )}
              >
                <span className={cn(
                  'w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0',
                  !showResult && !isSelected && 'border-line',
                  !showResult && isSelected && 'border-brand bg-brand',
                  showAsCorrect && 'border-green-500 bg-green-500',
                  showAsWrong && 'border-danger bg-danger'
                )}>
                  {!showResult && isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                  {showAsCorrect && <CheckCircle2 className="h-3.5 w-3.5 text-white" />}
                  {showAsWrong && <XCircle className="h-3.5 w-3.5 text-white" />}
                </span>
                <span className="flex-1">{opt.optionText}</span>
              </button>
            )
          })}
        </div>

        {showResult && (
          <div className={cn(
            'mt-4 p-4 rounded-input text-sm',
            isCorrect ? 'bg-green-500/10 text-green-700 dark:text-green-400' : 'bg-surface-2 text-muted'
          )}>
            <p className="font-medium mb-1">
              {isCorrect ? 'Correct!' : `Correct answer: ${question.options.find(o => o.id === result.correctOptionId)?.optionText}`}
            </p>
            <p>{question.explanation}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function Quiz() {
  const { id: manualId, sectionId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [section, setSection] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // Load section and quiz
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const [sectionsData, quizData] = await Promise.all([
          sectionsApi.listByManual(manualId),
          quizzesApi.getBySection(sectionId),
        ])

        if (!cancelled) {
          const sec = sectionsData.find(s => s.id === Number(sectionId))
          setSection(sec || null)
          setQuiz(quizData)
          setLoading(false)
        }
      } catch (e) {
        if (!cancelled) {
          setError(e.message || 'Failed to load quiz')
          toast.error('Could not load quiz')
          setLoading(false)
        }
      }
    }
    load()
    return () => { cancelled = true }
  }, [manualId, sectionId, toast])

  const handleSelect = useCallback((questionId, optionId) => {
    setAnswers(prev => ({ ...prev, [questionId]: optionId }))
  }, [])

  const handleSubmit = async () => {
    if (!quiz) return

    const questionIds = quiz.questions.map(q => q.id)
    const answeredCount = questionIds.filter(id => answers[id]).length

    if (answeredCount < questionIds.length) {
      toast.warning(`Please answer all ${questionIds.length} questions`)
      return
    }

    try {
      setSubmitting(true)
      const res = await quizzesApi.submit(quiz.id, answers)
      setResult(res)
      setSubmitted(true)

      if (res.isPassed) {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#0E9F6E', '#34D399', '#10B981']
        })
        toast.success(`Passed with ${res.score}%!`)

        // Update progress
        try {
          await progressApi.list() // This triggers backend to mark section as passed
        } catch {}
      } else {
        toast.warning(`Score: ${res.score}%. You need ${res.passingScore}% to pass.`)
      }
    } catch (e) {
      toast.error(e.message || 'Failed to submit quiz')
    } finally {
      setSubmitting(false)
    }
  }

  const handleRetry = () => {
    setAnswers({})
    setSubmitted(false)
    setResult(null)
  }

  const handleContinue = () => {
    if (!section || !quiz) return
    // Get the next section from the server to check if there's one
    // For now, navigate back to the reader - it will show the next section if available
    navigate(`/employee/manuals/${manualId}`)
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Skeleton variant="title" />
        <Skeleton variant="text" count={6} />
        <Skeleton variant="button" width="200px" />
      </div>
    )
  }

  if (error || !quiz || !section) {
    return (
      <EmptyState
        icon="document"
        title="Quiz not found"
        description="This quiz may not be available."
        action={
          <Button onClick={() => navigate(`/employee/manuals/${manualId}`)} leftIcon={<ArrowRight className="h-4 w-4" />}>
            Back to Manual
          </Button>
        }
      />
    )
  }

  const questionCount = quiz.questions.length
  const answeredCount = Object.keys(answers).length
  const progress = Math.round((answeredCount / questionCount) * 100)

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-2">
            <Badge tone="neutral" size="sm">
              Section {section.sectionNumber}
            </Badge>
            {submitted && result?.isPassed && (
              <Badge tone="success" size="sm" dot>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Passed
              </Badge>
            )}
          </div>
          <h1 className="text-heading-2 font-bold text-ink mb-2">
            {section.title} — Quiz
          </h1>
          <p className="text-body text-muted">
            Answer all questions to complete this section. You need {quiz.passingScore}% to pass.
          </p>

          {!submitted && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted">
                  Answered {answeredCount} of {questionCount}
                </span>
                <span className="text-sm font-semibold text-ink">{progress}%</span>
              </div>
              <ProgressBar value={progress} size="md" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Questions */}
      {!submitted ? (
        <>
          {quiz.questions.map((q, idx) => (
            <QuestionCard
              key={q.id}
              question={q}
              index={idx}
              selectedOption={answers[q.id]}
              onSelect={(optId) => handleSelect(q.id, optId)}
              disabled={false}
              showResult={false}
            />
          ))}

          <div className="flex items-center justify-between pt-4">
            <Button
              variant="secondary"
              onClick={() => navigate(`/employee/manuals/${manualId}`)}
              leftIcon={<ChevronLeft className="h-4 w-4" />}
            >
              Back to Reading
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={handleSubmit}
              loading={submitting}
              disabled={answeredCount < questionCount}
              leftIcon={<Award className="h-5 w-5" />}
            >
              Submit Answers
            </Button>
          </div>
        </>
      ) : (
        /* Results */
        <Card className="border-2">
          <CardContent className="p-8">
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <ProgressRing
                  value={result.score}
                  max={100}
                  size={140}
                  strokeWidth={10}
                  color={result.isPassed ? 'success' : 'danger'}
                >
                  <span className="text-3xl font-bold text-ink">{result.score}%</span>
                </ProgressRing>
              </div>

              {result.isPassed ? (
                <>
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <CheckCircle2 className="h-6 w-6 text-green-500" aria-hidden="true" />
                    <h2 className="text-heading-2 font-bold text-ink">Quiz Passed!</h2>
                  </div>
                  <p className="text-body text-muted">
                    You scored {result.correctCount} out of {result.totalQuestions} correct.
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <XCircle className="h-6 w-6 text-danger" aria-hidden="true" />
                    <h2 className="text-heading-2 font-bold text-ink">Not Quite There</h2>
                  </div>
                  <p className="text-body text-muted">
                    You need {quiz.passingScore}% to pass. Review the section and try again.
                  </p>
                </>
              )}
            </div>

            {/* Per-question breakdown */}
            <div className="space-y-4 mb-8">
              <h3 className="text-heading-3 font-semibold text-ink mb-4">Detailed Results</h3>
              {quiz.questions.map((q, idx) => {
                const qResult = result.results.find(r => r.questionId === q.id)
                const selectedOptionId = qResult?.selectedOptionId
                return (
                  <QuestionCard
                    key={q.id}
                    question={q}
                    selectedOption={selectedOptionId}
                    onSelect={() => {}}
                    disabled
                    showResult
                    result={qResult}
                  />
                )
              })}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {!result.isPassed ? (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleRetry}
                  leftIcon={<RotateCcw className="h-5 w-5" />}
                >
                  Retry Quiz
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleContinue}
                  rightIcon={<ChevronRight className="h-5 w-5" />}
                  leftIcon={<Sparkles className="h-5 w-5" />}
                >
                  Continue to Next Section
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}