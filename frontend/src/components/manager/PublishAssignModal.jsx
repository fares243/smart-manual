import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { Search, UserPlus, Users, Send, CheckCircle2 } from 'lucide-react'

export function PublishAssignModal({ isOpen, onClose, manual, employees, onConfirm, loading }) {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState([])
  const [publish, setPublish] = useState(true)

  const filtered = employees.filter(e =>
    e.name.toLowerCase().includes(search.toLowerCase()) ||
    e.email.toLowerCase().includes(search.toLowerCase())
  )

  const toggleAll = () => {
    if (selected.length === filtered.length) {
      setSelected([])
    } else {
      setSelected(filtered.map(e => e.id))
    }
  }

  const handleConfirm = () => {
    onConfirm(publish, selected)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={publish ? 'Publish & Assign' : 'Unpublish Manual'}
      size="lg"
      closeOnOverlay={!loading}
      closeOnEscape={!loading}
      footer={
        <div className="flex w-full justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button variant={publish ? 'primary' : 'danger'} onClick={handleConfirm} loading={loading} disabled={loading}>
            {publish ? 'Publish & Assign' : 'Unpublish'}
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            id="publish-toggle"
            checked={publish}
            onChange={(e) => setPublish(e.target.checked)}
            className="h-5 w-5 rounded border-line text-brand focus:ring-2 focus:ring-brand"
          />
          <label htmlFor="publish-toggle" className="flex-1 cursor-pointer">
            <p className="font-medium text-ink">{publish ? 'Publish this manual' : 'Unpublish this manual'}</p>
            <p className="text-body-sm text-muted mt-0.5">
              {publish ? 'Employees can access and complete this manual.' : 'Employees will no longer see this manual.'}
            </p>
          </label>
          <Badge tone={publish ? 'success' : 'neutral'} size="sm" dot>
            {publish ? 'Published' : 'Draft'}
          </Badge>
        </div>

        {publish && (
          <div className="space-y-4 border-t border-line pt-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-ink">Assign to Employees</h4>
              <Checkbox
                label={`Select all (${filtered.length})`}
                checked={selected.length === filtered.length && filtered.length > 0}
                onChange={toggleAll}
              />
            </div>
            <Input
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search />}
              className="w-full max-w-xs"
            />
            <div className="max-h-64 overflow-auto space-y-2">
              {employees.length === 0 ? (
                <div className="text-center py-8 text-muted">
                  <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No employees found. Add employees first.</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-8 text-muted">No matching employees</div>
              ) : (
                filtered.map(emp => (
                  <label key={emp.id} className="flex items-center justify-between p-3 bg-surface-2 rounded-input hover:bg-surface hover:bg-surface-2 transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(emp.id)}
                        onChange={(e) => setSelected(e.target.checked ? [...selected, emp.id] : selected.filter(id => id !== emp.id))}
                        className="h-4 w-4 rounded border-line text-brand focus:ring-2 focus:ring-brand"
                      />
                      <div>
                        <p className="font-medium text-ink">{emp.name}</p>
                        <p className="text-body-sm text-muted">{emp.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-body-sm text-muted">
                      <span>{emp.assignedCount || 0} manuals</span>
                      <Badge tone={emp.completionPct === 100 ? 'success' : 'neutral'} size="sm">{emp.completionPct || 0}%</Badge>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}