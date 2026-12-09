import { Component } from 'react'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // Keep the message visible in the console for debugging.
    console.error('Render error:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-bg flex items-center justify-center p-6">
          <div className="max-w-xl w-full bg-surface border border-line rounded-card p-8 shadow-soft">
            <h1 className="text-xl font-bold text-ink mb-2">Something broke on this screen</h1>
            <p className="text-sm text-muted mb-4">
              The page hit an unexpected error. The details below help fix it.
            </p>
            <pre className="text-xs bg-surface2 border border-line rounded-input p-4 overflow-auto whitespace-pre-wrap text-danger">
              {String(this.state.error?.stack || this.state.error?.message || this.state.error)}
            </pre>
            <button
              type="button"
              onClick={() => { this.setState({ error: null }); window.location.reload() }}
              className="mt-5 px-4 py-2 rounded-input bg-brand text-white text-sm font-medium hover:bg-brand-strong transition-colors"
            >
              Reload page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
