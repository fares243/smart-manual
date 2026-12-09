import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { manualsApi } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/layout/PageHeader'
import { Search, Plus, Eye, Edit, Trash2, MoreVertical, FileText, Clock } from 'lucide-react'
import { formatRelative, formatBytes } from '@/lib/utils'
import { useToast } from '@/components/ui/Toast'

export default function Manuals() {
  const navigate = useNavigate()
  const toast = useToast()

  const [manuals, setManuals] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState({ open: false, manual: null })
  const [publishConfirm, setPublishConfirm] = useState({ open: false, manual: null, publish: false })

  const load = async () => {
    try {
      const list = await manualsApi.list()
      setManuals(list)
    } catch (e) {
      toast.error(e.message || 'Failed to load manuals')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = manuals.filter(m =>
    m.title.toLowerCase().includes(search.toLowerCase())
  )

  const handleDelete = async (manual) => {
    try {
      await manualsApi.delete(manual.id)
      toast.success('Manual deleted')
      load()
    } catch (e) {
      toast.error(e.message || 'Delete failed')
    }
    setDeleteConfirm({ open: false, manual: null })
  }

  const handlePublishToggle = async (manual, isPublished) => {
    try {
      await manualsApi.publish(manual.id, isPublished, [])
      toast.success(isPublished ? 'Published' : 'Unpublished')
      load()
    } catch (e) {
      toast.error(e.message || 'Publish failed')
    }
    setPublishConfirm({ open: false, manual: null, publish: false })
  }

  return (
    <div className="container-narrow py-8">
      <PageHeader
        title="Manuals"
        subtitle="Manage your manuals — create, edit, publish, and assign."
        action={
          <Button variant="primary" leftIcon={<Plus />} onClick={() => navigate('/manager/manuals/new')}>
            New Manual
          </Button>
        }
      />

      {/* Toolbar */}
      <Card className="mb-6">
        <CardContent className="p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <Input
            placeholder="Search manuals..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search />}
            className="w-full sm:w-72"
          />
        </CardContent>
      </Card>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <ManualCardSkeleton key={i} />)}
        </div>
      ) : filtered.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((m) => <ManualCard key={m.id} manual={m} onOpen={() => navigate(`/manager/manuals/${m.id}`)} onDelete={() => setDeleteConfirm({ open: true, manual: m })} onPublishToggle={(pub) => setPublishConfirm({ open: true, manual: m, publish: pub })} />)}
        </div>
      ) : (
        <Card className="py-12 text-center">
          <EmptyState
            title={search ? 'No matching manuals' : 'No manuals yet'}
            description={search ? 'Try a different search term.' : 'Create your first manual by uploading a PDF or starting blank.'}
            icon="document"
            action={<Button variant="primary" leftIcon={<Plus />} onClick={() => navigate('/manager/manuals/new')}>Create Manual</Button>}
          />
        </Card>
      )}

      <ConfirmDialog
        isOpen={deleteConfirm.open}
        onClose={() => setDeleteConfirm({ open: false, manual: null })}
        onConfirm={handleDelete}
        title="Delete Manual"
        description={`Are you sure you want to delete "${deleteConfirm.manual?.title}"? This will remove all sections, quizzes, and assignments.`}
        confirmText="Delete"
        variant="danger"
      />

      <ConfirmDialog
        isOpen={publishConfirm.open}
        onClose={() => setPublishConfirm({ open: false, manual: null, publish: false })}
        onConfirm={() => handlePublishToggle(publishConfirm.manual, publishConfirm.publish)}
        title={publishConfirm.publish ? 'Publish Manual' : 'Unpublish Manual'}
        description={publishConfirm.publish ? 'This manual will become available to assigned employees.' : 'This manual will no longer be available to employees. Existing assignments will remain but employees cannot access it.'}
        confirmText={publishConfirm.publish ? 'Publish' : 'Unpublish'}
        variant={publishConfirm.publish ? 'primary' : 'danger'}
      />
    </div>
  )
}

function ManualCard({ manual, onOpen, onDelete, onPublishToggle }) {
  const statusTone = manual.isPublished ? 'success' : 'neutral'
  const statusLabel = manual.isPublished ? 'Published' : 'Draft'

  return (
    <Card hover>
      <CardContent className="p-5 flex flex-col">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="text-heading-4 text-ink truncate pr-2">{manual.title}</h3>
            <p className="text-body-sm text-muted mt-1 line-clamp-2">{manual.description || 'No description'}</p>
          </div>
          <Badge tone={statusTone} size="sm" dot>{statusLabel}</Badge>
        </div>

        <div className="flex flex-wrap gap-4 text-body-sm text-muted mb-4">
          <span className="flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> {manual.sectionsCount} sections</span>
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {manual.assignedCount} assigned</span>
          <span className="flex items-center gap-1">Updated {formatRelative(manual.updatedAt)}</span>
        </div>

        <CardFooter className="pt-3 mt-auto">
          <div className="flex gap-2 w-full">
            <Button variant="primary" size="sm" fullWidth leftIcon={<Eye />} onClick={onOpen}>Open</Button>
            <Button variant={manual.isPublished ? 'ghost' : 'secondary'} size="sm" onClick={() => onPublishToggle(!manual.isPublished)}>
              {manual.isPublished ? 'Unpublish' : 'Publish'}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onDelete()}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardFooter>
      </CardContent>
    </Card>
  )
}

function ManualCardSkeleton() {
  return (
    <Card>
      <CardContent className="p-5 space-y-3">
        <div className="flex justify-between">
          <Skeleton variant="title" width="60%" />
          <Skeleton variant="circle" width="28" height="28" />
        </div>
        <Skeleton variant="text" width="80%" />
        <Skeleton variant="text" width="50%" />
        <div className="flex gap-2">
          <Skeleton variant="button" width="70" />
          <Skeleton variant="button" width="70" />
          <Skeleton variant="button" width="40" />
        </div>
      </CardContent>
    </Card>
  )
}