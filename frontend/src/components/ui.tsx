import { Component, ReactNode } from 'react'
import { Loader2, RefreshCw, Volume2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { speak } from '../lib/languages'
import { LanguageCode } from '../types'

export function Brand({ to = '/' }: { to?: string }) {
  return <Link to={to} className="brand" aria-label="LinguaLeap home"><span className="brand-glyph" aria-hidden="true">अ</span>LinguaLeap</Link>
}

export function Loading({ label }: { label: string }) {
  return <div className="loading" role="status"><Loader2 className="spin" size={18} /> {label}</div>
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-note" role="alert">
      <span>{message}</span>
      {onRetry ? <button type="button" onClick={onRetry}><RefreshCw size={14} /> Try again</button> : null}
    </div>
  )
}

export function Listen({ text, code }: { text: string; code: LanguageCode }) {
  return <button type="button" className="listen" aria-label={`Hear ${text}`} onClick={() => speak(text, code)}><Volume2 size={16} /></button>
}

export function Meter({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="meter">
      <span>{label}</span><b>{note ?? `${Math.round(value)}%`}</b>
      <i role="presentation"><em style={{ width: `${Math.min(100, value)}%` }} /></i>
    </div>
  )
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="fatal">
        <h1>This page hit a problem</h1>
        <p>Your progress is saved on the server. Reload to pick up where you left off.</p>
        <button type="button" className="button" onClick={() => window.location.assign('/')}>Reload LinguaLeap</button>
      </main>
    )
  }
}
