import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { manualsApi, sectionsApi, quizzesApi, employeesApi, aiApi } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Checkbox } from '@/components/ui/Checkbox'
import { Tabs } from '@/components/ui/Tabs'
import { PageHeader } from '@/components/layout/PageHeader'
import { ChevronUp, ChevronDown, GripVertical, Edit, Trash2, Plus, Eye, Send, Brain, Zap, FileText, Layers, BookOpen } from 'lucide-react'
import { formatRelative } from '@/lib/utils'
import { SectionEditor } from '@/components/manager/SectionEditor'
import { QuizEditor } from '@/components/manager/QuizEditor'
import { PublishAssignModal } from '@/components/manager/PublishAssignModal'
import { useToast } from '@/components/ui/Toast'

export default function ManualEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [manual, setManual] = useState(null)
  const [sections, setSections] = useState([])
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Modals
  const [editTitleDesc, setEditTitleDesc] = useState({ open: false, title: '', desc: '' })
  const [deleteConfirm, setDeleteConfirm] = useState(false)
  const [publishAssignOpen, setPublishAssignOpen] = useState(false)
  const [editingSection, setEditingSection] = useState(null)
  const [editingQuizSection, setEditingQuizSection] = useState(null)

  const load = useCallback(async () => {
    try {
      setLoading(true)
      const [m, secs, emps] = await Promise.all([
        manualsApi.get(id),
        sectionsApi.listByManual(id),
        employeesApi.list(),
      ])
      setManual(m)
      setSections(secs)
      setEmployees(emps)
    } catch (e) {
      toast.error(e.message || 'Failed to load manual')
      navigate('/manager/manuals')
    } finally {
      setLoading(false)
    }
  }, [id, navigate, toast])

  useEffect(() => { load() }, [load])

  const handleSaveTitleDesc = async () => {
    try {
      setSaving(true)
      await manualsApi.update(id, editTitleDesc.title, editTitleDesc.desc)
      setManual({ ...manual, title: editTitleDesc.title, description: editTitleDesc.desc })
      toast.success('Saved')
      setEditTitleDesc({ open: false, title: '', desc: '' })
    } catch (e) {
      toast.error(e.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handlePublishAssign = async (isPublished, employeeIds) => {
    try {
      setSaving(true)
      await manualsApi.publish(id, isPublished, employeeIds || [])
      toast.success(isPublished ? 'Published & assigned' : 'Unpublished')
      load()
    } catch (e) {
      toast.error(e.message || 'Publish failed')
    } finally {
      setSaving(false)
      setPublishAssignOpen(false)
    }
  }

  const handleDelete = async () => {
    try {
      await manualsApi.delete(id)
      toast.success('Manual deleted')
      navigate('/manager/manuals')
    } catch (e) {
      toast.error(e.message || 'Delete failed')
    }
    setDeleteConfirm(false)
  }

  const handleReorder = async (fromIndex, toIndex) => {
    try {
      const newOrder = [...sections]
      const [moved] = newOrder.splice(fromIndex, 1)
      newOrder.splice(toIndex, 0, moved)
      await sectionsApi.reorder(id, newOrder.map(s => s.id))
      load()
    } catch (e) {
      toast.error(e.message || 'Reorder failed')
    }
  }

  const openSectionModal = (section = null) => setEditingSection(section)
  const openQuizModal = (section) => setEditingQuizSection(section)

  const deleteSection = async (sectionId) => {
    try {
      await sectionsApi.delete(sectionId)
      toast.success('Section deleted')
      load()
    } catch (e) {
      toast.error(e.message || 'Delete failed')
    }
  }

  const handleSectionSave = async (sectionData) => {
    try {
      setSaving(true)
      if (editingSection) {
        await sectionsApi.update(editingSection.id, sectionData)
      } else {
        await sectionsApi.create(id, sectionData.title, sectionData.content, sectionData.sectionNumber, sectionData.imageUrl, sectionData.keyPoints, sectionData.estimatedMinutes)
      }
      toast.success(editingSection ? 'Section updated' : 'Section created')
      setEditingSection(null)
      load()
    } catch (e) {
      toast.error(e.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleQuizSave = async (quizData) => {
    try {
      setSaving(true)
      const existingQuiz = await quizzesApi.getBySection(editingQuizSection.id).catch(() => null)
      if (existingQuiz) {
        await quizzesApi.update(existingQuiz.id, quizData)
      } else {
        await quizzesApi.create(editingQuizSection.id, quizData.passingScore, quizData.questions)
      }
      toast.success('Quiz saved')
      setEditingQuizSection(null)
      load()
    } catch (e) {
      toast.error(e.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleAiQuizGenerate = async () => {
    try {
      setSaving(true)
      await aiApi.generateQuiz(editingQuizSection.id)
      toast.success('Quiz regenerated')
      load()
    } catch (e) {
      toast.error(e.message || 'AI generation failed')
    } finally {
      setSaving(false)
    }
  }

  const handleAiImprove = async () => {
    try {
      setSaving(true)
      const result = await aiApi.improveSection(editingSection.id)
      if (result?.content) {
        await sectionsApi.update(editingSection.id, { content: result.content })
      }
      toast.success('Section improved')
      load()
    } catch (e) {
      toast.error(e.message || 'AI improvement failed')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="container-narrow py-8">
        <PageHeader title="Loading..." />
        <ManualEditorSkeleton />
      </div>
    )
  }

  if (!manual) return null

  return (
    <div className="container-narrow py-8">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end gap-4">
        <div className="flex-1">
          <PageHeader
            title={manual.title}
            subtitle={manual.description}
            breadcrumbs={[
              { label: 'Manuals', path: '/manager/manuals' },
              { label: manual.title },
            ]}
          />
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Badge tone={manual.isPublished ? 'success' : 'neutral'} size="lg" dot>
            {manual.isPublished ? 'Published' : 'Draft'}
          </Badge>
          <Button variant="secondary" leftIcon={<Edit />} onClick={() => setEditTitleDesc({ open: true, title: manual.title, desc: manual.description || '' })}>
            Edit
          </Button>
          <Button variant={manual.isPublished ? 'ghost' : 'primary'} leftIcon={<Send />} onClick={() => setPublishAssignOpen(true)}>
            {manual.isPublished ? 'Manage Assignments' : 'Publish & Assign'}
          </Button>
          <Button variant="ghost" onClick={() => setDeleteConfirm(true)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Tabs for Sections / Analytics */}
      <Tabs defaultValue="sections" variant="line">
        <Tabs.TabList>
          <Tabs.Tab value="sections"><BookOpen className="h-4 w-4 mr-2" /> Sections & Quizzes</Tabs.Tab>
        </Tabs.TabList>

        <Tabs.TabPanel value="sections">
          <div className="mt-6">
            {sections.length === 0 ? (
              <Card className="py-12 text-center">
                <EmptyState
                  title="No sections yet"
                  description="Add your first section to start building this manual."
                  icon="document"
                  action={<Button variant="primary" leftIcon={<Plus />} onClick={() => openSectionModal()}>Add Section</Button>}
                />
              </Card>
            ) : (
              <div className="space-y-3">
                {sections.map((section, idx) => (
                  <SectionRow
                    key={section.id}
                    section={section}
                    index={idx}
                    total={sections.length}
                    onEdit={() => openSectionModal(section)}
                    onDelete={() => deleteSection(section.id)}
                    onReorder={handleReorder}
                    onQuizClick={() => openQuizModal(section)}
                  />
                ))}
                <div className="flex justify-center pt-4">
                  <Button variant="secondary" leftIcon={<Plus />} onClick={openSectionModal}>Add Section</Button>
                </div>
              </div>
            )}
          </div>
        </Tabs.TabPanel>
      </Tabs>

      {/* Modals */}
      <Modal
        isOpen={editTitleDesc.open}
        onClose={() => setEditTitleDesc({ open: false, title: '', desc: '' })}
        title="Edit Manual"
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditTitleDesc({ open: false, title: '', desc: '' })}>Cancel</Button>
            <Button variant="primary" onClick={handleSaveTitleDesc} loading={saving}>Save</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Title" value={editTitleDesc.title} onChange={(e) => setEditTitleDesc({ ...editTitleDesc, title: e.target.value })} />
          <Textarea label="Description" value={editTitleDesc.desc} onChange={(e) => setEditTitleDesc({ ...editTitleDesc, desc: e.target.value })} rows={3} />
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={deleteConfirm}
        onClose={() => setDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Manual"
        description={`Are you sure you want to delete "${manual.title}"? This will remove all sections, quizzes, and assignments.`}
        confirmText="Delete"
        variant="danger"
      />

      <PublishAssignModal
        isOpen={publishAssignOpen}
        onClose={() => setPublishAssignOpen(false)}
        manual={manual}
        employees={employees}
        onConfirm={handlePublishAssign}
        loading={saving}
      />

      <SectionEditor
        isOpen={!!editingSection}
        onClose={() => setEditingSection(null)}
        section={editingSection}
        onSave={handleSectionSave}
        onAiImprove={handleAiImprove}
        loading={saving}
      />

      <QuizEditor
        isOpen={!!editingQuizSection}
        onClose={() => setEditingQuizSection(null)}
        section={editingQuizSection}
        onSave={handleQuizSave}
        onAiGenerate={handleAiQuizGenerate}
        loading={saving}
      />
    </div>
  )
}

function ManualEditorSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton variant="card" />
      <Skeleton variant="card" className="h-64" />
    </div>
  )
}

function SectionRow({ section, index, total, onEdit, onDelete, onReorder, onQuizClick }) {
  return (
    <Card hover>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center text-muted p-2">
            <GripVertical className="h-5 w-5 cursor-grab" />
            <span className="text-xs font-mono text-muted">{index + 1}</span>
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-heading-4 text-ink truncate">{section.title}</h4>
            <p className="text-body-sm text-muted">{section.keyPoints?.length || 0} key points · ~{section.estimatedMinutes || 0} min</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => onQuizClick(section)}>
              <Layers className="h-4 w-4" />
              <span className="hidden sm:inline">Quiz</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={onEdit}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={onDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
            {index > 0 && <Button variant="ghost" size="sm" onClick={() => onReorder(index, index - 1)}><ChevronUp className="h-4 w-4" /></Button>}
            {index < total - 1 && <Button variant="ghost" size="sm" onClick={() => onReorder(index, index + 1)}><ChevronDown className="h-4 w-4" /></Button>}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}