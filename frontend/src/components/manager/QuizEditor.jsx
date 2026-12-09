import { useState, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Card, CardContent } from '@/components/ui/Card'
import { Plus, Trash2, Radio, CheckCircle2, X, Brain, Zap, Loader2, Copy, ChevronUp, ChevronDown } from 'lucide-react'
import { quizzesApi } from '@/services/api'

export function QuizEditor({ isOpen, onClose, section, onSave, onAiGenerate, onAiImprove, loading }) {
  const [quiz, setQuiz] = useState({
    passingScore: 70,
    questions: [],
  })
  const [aiLoading, setAiLoading] = useState(false)
  const [expandedQuestion, setExpandedQuestion] = useState(null)

  const loadQuiz = useCallback(async () => {
    if (!section) return
    try {
      const q = await quizzesApi.getBySection(section.id)
      setQuiz({
        passingScore: q.passingScore,
        questions: q.questions?.map(qu => ({
          id: qu.id,
          questionText: qu.questionText,
          explanation: qu.explanation,
          options: qu.options?.map(opt => ({
            id: opt.id,
            optionText: opt.optionText,
            isCorrect: opt.isCorrect,
          })) || [],
        })) || [],
      })
    } catch (e) {
      // No quiz exists yet
      setQuiz({ passingScore: 70, questions: [] })
    }
  }, [section])

  useEffect(() => {
    if (isOpen && section) loadQuiz()
  }, [isOpen, section, loadQuiz])

  const addQuestion = () => {
    const newId = `q_${Date.now()}_${Math.random().toString(36).slice(2)}`
    setQuiz(prev => ({
      ...prev,
      questions: [...prev.questions, {
        id: newId,
        questionText: '',
        explanation: '',
        options: [
          { id: `o_${Date.now()}_1`, optionText: '', isCorrect: true },
          { id: `o_${Date.now()}_2`, optionText: '', isCorrect: false },
          { id: `o_${Date.now()}_3`, optionText: '', isCorrect: false },
          { id: `o_${Date.now()}_4`, optionText: '', isCorrect: false },
        ],
      }],
    }))
  }

  const removeQuestion = (qid) => {
    setQuiz(prev => ({ ...prev, questions: prev.questions.filter(q => q.id !== qid) }))
  }

  const addOption = (qid) => {
    setQuiz(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === qid ? { ...q, options: [...q.options, { id: `o_${Date.now()}_${q.options.length + 1}`, optionText: '', isCorrect: false }] } : q
      ),
    }))
  }

  const removeOption = (qid, oid) => {
    setQuiz(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === qid ? { ...q, options: q.options.filter(o => o.id !== oid) } : q
      ),
    }))
  }

  const updateQuestion = (qid, field, value) => {
    setQuiz(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === qid ? { ...q, [field]: value } : q
      ),
    }))
  }

  const updateOption = (qid, oid, field, value) => {
    setQuiz(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === qid ? { ...q, options: q.options.map(o => o.id === oid ? { ...o, [field]: value } : o) } : q
      ),
    }))
  }

  const setCorrectOption = (qid, oid) => {
    setQuiz(prev => ({
      ...prev,
      questions: prev.questions.map(q =>
        q.id === qid ? { ...q, options: q.options.map(o => ({ ...o, isCorrect: o.id === oid })) } : q
      ),
    }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (quiz.questions.length < 1) return
    const valid = quiz.questions.every(q =>
      q.questionText.trim() &&
      q.options.length >= 2 &&
      q.options.filter(o => o.optionText.trim()).length >= 2 &&
      q.options.some(o => o.isCorrect)
    )
    if (!valid) return
    onSave(quiz)
  }

  const handleAiGenerate = async () => {
    setAiLoading(true)
    try {
      await onAiGenerate()
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Quiz: ${section?.title || 'Section'}`}
      size="full"
      closeOnOverlay={false}
      closeOnEscape={false}
      footer={
        <form onSubmit={handleSubmit} className="w-full flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="button" variant="secondary" leftIcon={<Brain />} onClick={handleAiGenerate} loading={aiLoading} disabled={aiLoading}>
            AI: Regenerate Quiz
          </Button>
          <Button type="submit" variant="primary" loading={loading} disabled={loading}>
            Save Quiz
          </Button>
        </form>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center gap-4">
          <Input label="Passing Score %" type="number" min="0" max="100" value={quiz.passingScore} onChange={(e) => setQuiz({ ...quiz, passingScore: parseInt(e.target.value) || 70 })} className="w-32" />
          <Badge tone="info" size="sm">{quiz.questions.length} questions</Badge>
        </div>

        {quiz.questions.length === 0 ? (
          <div className="text-center py-12">
            <EmptyState
              title="No questions yet"
              description="Add questions to build this quiz. Each question needs at least 2 options with exactly one correct answer."
              icon="document"
              action={<Button variant="primary" leftIcon={<Plus />} type="button" onClick={addQuestion}>Add Question</Button>}
            />
          </div>
        ) : (
          <div className="space-y-4">
            {quiz.questions.map((q, qi) => (
              <Card key={q.id} className="overflow-hidden">
                <CardContent className="p-4 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <Input
                        label={`Question ${qi + 1}`}
                        value={q.questionText}
                        onChange={(e) => updateQuestion(q.id, 'questionText', e.target.value)}
                        placeholder="Enter question text..."
                      />
                      <Textarea
                        label="Explanation (shown after answer)"
                        value={q.explanation}
                        onChange={(e) => updateQuestion(q.id, 'explanation', e.target.value)}
                        rows={2}
                        placeholder="Why is this the correct answer?"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setExpandedQuestion(expandedQuestion === q.id ? null : q.id)}>
                        {expandedQuestion === q.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => removeQuestion(q.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {expandedQuestion === q.id && (
                    <div className="space-y-3 pt-4 border-t border-line">
                      <div className="flex items-center justify-between">
                        <h5 className="font-medium text-ink">Options (min 2, exactly 1 correct)</h5>
                        <Button variant="secondary" size="sm" leftIcon={<Plus />} onClick={() => addOption(q.id)} disabled={q.options.length >= 6}>
                          Add Option
                        </Button>
                      </div>
                      <div className="space-y-2">
                        {q.options.map((opt, oi) => (
                          <div key={opt.id} className="flex items-center gap-3 p-3 bg-surface-2 rounded-input">
                            <Radio
                              className={cn('h-5 w-5 text-brand', opt.isCorrect && 'text-brand')}
                              checked={opt.isCorrect}
                              onChange={() => setCorrectOption(q.id, opt.id)}
                            />
                            <Input
                              value={opt.optionText}
                              onChange={(e) => updateOption(q.id, opt.id, 'optionText', e.target.value)}
                              placeholder={`Option ${oi + 1}`}
                              className="flex-1"
                            />
                            {q.options.length > 2 && (
                              <Button variant="ghost" size="sm" onClick={() => removeOption(q.id, opt.id)}>
                                <X className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}

            <div className="flex justify-center">
              <Button type="button" variant="secondary" leftIcon={<Plus />} onClick={addQuestion} disabled={quiz.questions.length >= 15}>
                Add Question
              </Button>
            </div>
          </div>
        )}
      </form>
    </Modal>
  )
}