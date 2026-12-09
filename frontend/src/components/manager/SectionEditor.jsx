import { useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Tabs } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui/Badge'
import { ChevronDown, ChevronUp, Eye, Edit, Save, X, FileText, Code2, Brain, Zap, Loader2 } from 'lucide-react'
import { marked } from 'marked'

export function SectionEditor({ isOpen, onClose, section, onSave, onAiImprove, loading }) {
  const [form, setForm] = useState({
    title: '',
    content: '',
    keyPoints: '',
    estimatedMinutes: 10,
    sectionNumber: 1,
    imageUrl: '',
    videoUrl: '',
  })
  const [activeTab, setActiveTab] = useState('write')
  const [previewHtml, setPreviewHtml] = useState('')
  const textareaRef = useRef(null)
  const [aiImproving, setAiImproving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      if (section) {
        setForm({
          title: section.title,
          content: section.content || '',
          keyPoints: section.keyPoints?.join(', ') || '',
          estimatedMinutes: section.estimatedMinutes || 10,
          sectionNumber: section.sectionNumber || 1,
          imageUrl: section.imageUrl || '',
          videoUrl: section.videoUrl || '',
        })
      } else {
        setForm({ title: '', content: '', keyPoints: '', estimatedMinutes: 10, sectionNumber: 1, imageUrl: '', videoUrl: '' })
      }
      setActiveTab('write')
    }
  }, [isOpen, section])

  useEffect(() => {
    if (activeTab === 'preview') {
      setPreviewHtml(marked.parse(form.content || ''))
    }
  }, [form.content, activeTab])

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleKeyPointsChange = (e) => {
    handleChange('keyPoints', e.target.value)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const keyPoints = form.keyPoints.split(',').map(s => s.trim()).filter(Boolean)
    onSave({ ...form, keyPoints })
  }

  const handleAiImproveClick = async () => {
    if (!section || !onAiImprove) return
    setAiImproving(true)
    try {
      await onAiImprove()
    } finally {
      setAiImproving(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={section ? 'Edit Section' : 'Add Section'}
      size="xl"
      closeOnOverlay={false}
      closeOnEscape={false}
      footer={
        <form onSubmit={handleSubmit} className="w-full flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          {section && onAiImprove && (
            <Button
              type="button"
              variant="secondary"
              leftIcon={<Brain />}
              onClick={handleAiImproveClick}
              loading={aiImproving}
              disabled={aiImproving || loading}
            >
              AI: Improve
            </Button>
          )}
          <Button type="submit" variant="primary" loading={loading}>{section ? 'Save' : 'Create'}</Button>
        </form>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Title" value={form.title} onChange={(e) => handleChange('title', e.target.value)} required />
        <Input label="Section Number" type="number" min="1" value={form.sectionNumber} onChange={(e) => handleChange('sectionNumber', parseInt(e.target.value) || 1)} className="w-32" />
        <Input label="Estimated Minutes" type="number" min="1" value={form.estimatedMinutes} onChange={(e) => handleChange('estimatedMinutes', parseInt(e.target.value) || 10)} className="w-32" />
        <Input label="Image URL (optional)" value={form.imageUrl} onChange={(e) => handleChange('imageUrl', e.target.value)} placeholder="https://..." />
        <Input label="Video URL (optional)" value={form.videoUrl} onChange={(e) => handleChange('videoUrl', e.target.value)} placeholder="https://www.youtube.com/watch?v=…" hint="YouTube or Vimeo — plays inside Focus Mode." />
        <Input label="Key Points (comma-separated)" value={form.keyPoints} onChange={handleKeyPointsChange} hint="e.g. Safety protocols, Emergency contacts, Reporting procedures" />

        <Tabs defaultValue="write" value={activeTab} onChange={setActiveTab} variant="soft">
          <Tabs.TabList>
            <Tabs.Tab value="write"><Edit className="h-4 w-4 mr-1" /> Write</Tabs.Tab>
            <Tabs.Tab value="preview"><Eye className="h-4 w-4 mr-1" /> Preview</Tabs.Tab>
          </Tabs.TabList>

          <Tabs.TabPanel value="write">
            <Textarea
              ref={textareaRef}
              label="Content (Markdown)"
              value={form.content}
              onChange={(e) => handleChange('content', e.target.value)}
              rows={18}
              hint="Supports Markdown: headings, lists, bold, italics, code blocks, tables"
            />
          </Tabs.TabPanel>

          <Tabs.TabPanel value="preview">
            <div className="prose prose-invert max-w-none p-4 bg-surface-2 rounded-input min-h-[300px]" dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </Tabs.TabPanel>
        </Tabs>
      </form>
    </Modal>
  )
}