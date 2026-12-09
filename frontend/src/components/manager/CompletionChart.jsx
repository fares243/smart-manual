export function CompletionChart({ data }) {
  const rows = [
    { label: 'Completion rate', value: Math.round(data?.completionRate || 0), bar: 'bg-brand' },
    { label: 'Average quiz score', value: Math.round(data?.avgScore || 0), bar: 'bg-info' },
  ]

  return (
    <div className="space-y-6 pt-2">
      {rows.map((row) => (
        <div key={row.label}>
          <div className="flex items-baseline justify-between mb-2">
            <span className="text-sm text-muted">{row.label}</span>
            <span className="text-lg font-semibold text-ink tabular-nums">{row.value}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-surface-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${row.bar} transition-all duration-500`}
              style={{ width: `${Math.min(100, Math.max(0, row.value))}%` }}
            />
          </div>
        </div>
      ))}
      <div className="flex items-center gap-4 pt-1 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand" /> Completion</span>
        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-info" /> Avg score</span>
      </div>
    </div>
  )
}
