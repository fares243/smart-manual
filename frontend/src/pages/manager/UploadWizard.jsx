import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { manualsApi } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Textarea } from '@/components/ui/Textarea'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Stepper } from '@/components/ui/Stepper'
import { useToast } from '@/components/ui/Toast'
import { PageHeader } from '@/components/layout/PageHeader'
import { Upload, FileText, X, AlertCircle, RotateCw, Send, Zap, Brain } from 'lucide-react'

const STEPS = [
  { id: 'queued', label: 'Queued', description: 'Waiting to start' },
  { id: 'extracting', label: 'Extracting', description: 'Reading PDF text' },
  { id: 'analyzing', label: 'Analyzing', description: 'Understanding structure' },
  { id: 'structuring', label: 'Structuring', description: 'Creating sections' },
  { id: 'quizzes', label: 'Generating Quizzes', description: 'AI quiz creation' },
  { id: 'saving', label: 'Saving', description: 'Persisting manual' },
  { id: 'ready', label: 'Ready', description: 'Manual created' },
]

export default function UploadWizard() {
  const navigate = useNavigate()
  const toast = useToast()

  const [mode, setMode] = useState('upload')
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState(null)
  const [dragActive, setDragActive] = useState(false)

  const [blankTitle, setBlankTitle] = useState('')
  const [blankDesc, setBlankDesc] = useState('')

  const [jobId, setJobId] = useState(null)
  const [job, setJob] = useState(null)
  const [currentStep, setCurrentStep] = useState(1)
  const [logs, setLogs] = useState([])
  const [error, setError] = useState(null)
  const [polling, setPolling] = useState(false)

  const fileInputRef = useRef(null)

  // drag & drop handlers
  const handleDrag = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true)
    else if (e.type === 'dragleave') setDragActive(false)
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files.length) {
      validateAndSetFile(e.dataTransfer.files[0])
    }
  }, [])

  const handleFileChange = (e) => {
    if (e.target.files.length) {
      validateAndSetFile(e.target.files[0])
    }
  }

  const validateAndSetFile = (f) => {
    setFileError(null)
    if (f.type !== 'application/pdf') {
      setFileError('Only PDF files are allowed.')
      return
    }
    if (f.size > 25 * 1024 * 1024) {
      setFileError('File must be 25MB or smaller.')
      return
    }
    setFile(f)
  }

  // upload flow
  const handleUpload = async () => {
    if (!file) return
    setError(null)
    setLogs([])
    setCurrentStep(1)
    setJobId(null)
    setJob(null)

    try {
      const res = await manualsApi.upload(file)
      setJobId(res.jobId)
      startPolling(res.jobId)
    } catch (e) {
      setError(e.message || 'Upload failed')
    }
  }

  const startPolling = (id) => {
    setPolling(true)
    const poll = async () => {
      try {
        const j = await manualsApi.getJob(id)
        setJob(j)
        const stepIdx = STEPS.findIndex(s => s.id === j.status)
        if (stepIdx >= 0) setCurrentStep(stepIdx + 1)
        if (j.log) {
          setLogs(j.log)
        }
        if (j.status === 'ready') {
          setPolling(false)
          toast.success('Manual created!')
          navigate(`/manager/manuals/${j.manualId}`)
        } else if (j.status === 'failed') {
          setPolling(false)
          setError(j.error || 'Generation failed')
        } else {
          setTimeout(poll, 1200)
        }
      } catch (e) {
        setPolling(false)
        setError(e.message || 'Polling failed')
      }
    }
    poll()
  }

  const handleRetry = () => {
    if (jobId) startPolling(jobId)
  }

  const handleBlankCreate = async () => {
    if (!blankTitle.trim()) return
    try {
      const m = await manualsApi.create(blankTitle.trim(), blankDesc.trim())
      toast.success('Blank manual created')
      navigate(`/manager/manuals/${m.id}`)
    } catch (e) {
      toast.error(e.message || 'Create failed')
    }
  }

  const handleRemoveFile = () => {
    setFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div className="container-narrow py-8 max-w-3xl">
      <PageHeader
        title="New Manual"
        subtitle="Upload a PDF to auto-generate sections and quizzes, or start with a blank manual."
      />

      <div className="space-y-6">
        {/* Mode selector */}
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-4" role="radiogroup">
              <label className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-card border-2 transition-colors cursor-pointer ${mode === 'upload' ? 'border-brand bg-brand-soft' : 'border-line hover:border-brand/50'}`}>
                <input type="radio" name="mode" value="upload" checked={mode === 'upload'} onChange={() => setMode('upload')} className="sr-only" />
                <Upload className="h-6 w-6" />
                <span className="font-medium">Upload PDF</span>
              </label>
              <label className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-card border-2 transition-colors cursor-pointer ${mode === 'blank' ? 'border-brand bg-brand-soft' : 'border-line hover:border-brand/50'}`}>
                <input type="radio" name="mode" value="blank" checked={mode === 'blank'} onChange={() => setMode('blank')} className="sr-only" />
                <FileText className="h-6 w-6" />
                <span className="font-medium">Blank Manual</span>
              </label>
            </div>
          </CardContent>
        </Card>

        {mode === 'upload' ? (
          <UploadPanel
            file={file}
            fileError={fileError}
            dragActive={dragActive}
            onDrag={handleDrag}
            onDrop={handleDrop}
            onFileChange={handleFileChange}
            onUpload={handleUpload}
            uploading={!!jobId && !job}
            jobId={jobId}
            fileInputRef={fileInputRef}
            onRemoveFile={handleRemoveFile}
          />
        ) : (
          <BlankPanel
            title={blankTitle}
            setTitle={setBlankTitle}
            desc={blankDesc}
            setDesc={setBlankDesc}
            onCreate={handleBlankCreate}
          />
        )}

        {job && <ProgressPanel job={job} currentStep={currentStep} logs={logs} error={error} onRetry={handleRetry} />}
      </div>
    </div>
  )
}

function UploadPanel({ file, fileError, dragActive, onDrag, onDrop, onFileChange, onUpload, uploading, jobId, fileInputRef, onRemoveFile }) {
  return (
    <Card>
      <CardContent className="p-6">
        {!file ? (
          <div
            className={`relative border-2 border-dashed rounded-card p-8 text-center transition-colors ${dragActive ? 'border-brand bg-brand-soft' : 'border-line hover:border-brand/50'}`}
            onDragEnter={onDrag}
            onDragLeave={onDrag}
            onDragOver={onDrag}
            onDrop={onDrop}
          >
            <input type="file" accept=".pdf" onChange={onFileChange} className="sr-only" id="pdf-upload" ref={fileInputRef} />
            <label htmlFor="pdf-upload" className="cursor-pointer">
              <Upload className="h-12 w-12 mx-auto text-muted mb-4" />
              <p className="text-body text-ink mb-1">Drag & drop a PDF here, or click to browse</p>
              <p className="text-body-sm text-muted">PDF only · Max 25MB</p>
            </label>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-surface-2 rounded-input">
              <div className="flex items-center gap-3">
                <FileText className="h-8 w-8 text-brand" />
                <div>
                  <p className="font-medium text-ink">{file.name}</p>
                  <p className="text-body-sm text-muted">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={onRemoveFile}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            {fileError && <p className="text-sm text-danger flex items-center gap-1"><AlertCircle className="h-4 w-4" /> {fileError}</p>}
            <Button variant="primary" fullWidth leftIcon={<Send />} onClick={onUpload} disabled={uploading} loading={uploading}>
              {uploading ? 'Uploading...' : 'Upload & Generate'}
            </Button>
          </div>
        )}

        {jobId && !uploading && (
          <div className="mt-4 p-3 bg-info/10 border border-info/20 rounded-input text-sm text-info">
            Upload accepted. Job ID: <code className="font-mono ml-2">{jobId}</code>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function BlankPanel({ title, setTitle, desc, setDesc, onCreate }) {
  return (
    <Card>
      <CardContent className="p-6 space-y-4">
        <Input label="Title" placeholder="e.g. Employee Handbook" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Textarea label="Description" placeholder="Brief description of this manual" value={desc} onChange={(e) => setDesc(e.target.value)} rows={3} />
        <Button variant="primary" fullWidth leftIcon={<Zap />} onClick={onCreate} disabled={!title.trim()}>
          Create Blank Manual
        </Button>
        <p className="text-body-sm text-muted text-center">You can add sections and quizzes in the editor after creation.</p>
      </CardContent>
    </Card>
  )
}

function ProgressPanel({ job, currentStep, logs, error, onRetry }) {
  const progressPct = job.progress || (currentStep / STEPS.length) * 100

  return (
    <Card>
      <CardHeader>
        <CardTitle>Generation Progress</CardTitle>
        <CardDescription>{error ? 'Generation failed' : 'Your manual is being created...'}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Stepper steps={STEPS} currentStep={currentStep} />
        <ProgressBar value={progressPct} size="lg" showLabel label="Overall Progress" />
        <div className="space-y-2 max-h-64 overflow-auto bg-surface-2 rounded-input p-3 font-mono text-xs">
          {logs.map((log, i) => (
            <div key={i} className="flex items-center gap-2 text-muted">
              <span className="text-[10px] opacity-50">[{new Date(log.at).toLocaleTimeString()}]</span>
              <span>{log.message}</span>
            </div>
          ))}
          {logs.length === 0 && <div className="text-muted text-center py-4">Waiting for logs...</div>}
        </div>
        {error && (
          <div className="p-4 bg-danger/10 border border-danger/20 rounded-input flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-danger flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-danger">Generation Failed</p>
              <p className="text-body-sm text-muted mt-1">{error}</p>
              <Button variant="danger" size="sm" leftIcon={<RotateCw />} onClick={onRetry} className="mt-2">Retry</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}