import { Component } from 'react'
import { RotateCcw, Sparkles } from 'lucide-react'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' }
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) console.error('Studio ErrorBoundary:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-shell">
          <div className="error-boundary-card">
            <span className="drop-icon-btn" style={{ margin: '0 auto 14px' }}>
              <Sparkles size={24} />
            </span>
            <h2>Something paused in this view</h2>
            <p>{this.state.message}</p>
            <div className="error-boundary-actions">
              <button
                type="button"
                className="btn-lime"
                onClick={() => {
                  this.setState({ hasError: false, message: '' })
                  this.props.onRecover?.()
                }}
              >
                <RotateCcw size={14} /> Return to Studio Hub
              </button>
              <button type="button" className="btn-ghost" onClick={() => window.location.reload()}>
                Reload App
              </button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
