import { useEffect, useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'

import { Brand, ErrorNote } from '../components/ui'
import { errorMessage, fetchAuthOptions, forgotPassword, loginUser, registerUser, resetPassword, verifyEmail } from '../lib/api'
import { isLanguage, LANGUAGE_META } from '../lib/languages'
import { useGuest } from '../lib/useGuest'
import { useAuthStore } from '../store/auth'
import { LanguageCode } from '../types'

type Mode = 'register' | 'login' | 'forgot'

const titles: Record<Mode, string> = {
  register: 'Create your account',
  login: 'Sign in',
  forgot: 'Reset your password',
}

export default function AuthPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { user, signIn } = useAuthStore()
  const guest = useGuest()
  const requested = params.get('language')
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'login' ? 'login' : 'register')
  const [form, setForm] = useState({
    name: '', email: '', password: '', proficiency: 'beginner',
    selected_language: (isLanguage(requested) ? requested : 'hi') as LanguageCode,
  })
  const [reset, setReset] = useState({ token: '', password: '' })
  const [resetSent, setResetSent] = useState(false)
  const [canReset, setCanReset] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => { fetchAuthOptions().then((data) => setCanReset(data.password_reset)).catch(() => setCanReset(false)) }, [])

  if (user && !loading) return <Navigate to="/app/today" replace />

  const change = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [field]: event.target.value })
  const switchTo = (next: Mode) => { setMode(next); setError(''); setNotice('') }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true); setError(''); setNotice('')
    try {
      if (mode === 'forgot') {
        if (resetSent) {
          await resetPassword(reset.token, reset.password)
          setMode('login'); setResetSent(false); setNotice('Password changed. Sign in with the new one.')
        } else {
          const data = await forgotPassword(form.email)
          setResetSent(true)
          setReset({ token: data.reset_token || '', password: '' })
          setNotice('If that account exists, a reset code is on its way to your inbox.')
        }
        return
      }
      const data = mode === 'register' ? await registerUser(form) : await loginUser(form.email, form.password)
      if (data.verification_token) await verifyEmail(data.verification_token)
      signIn(data.user, data.access_token, data.refresh_token)
      navigate('/app/today')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth" data-lang={form.selected_language}>
      <aside className="auth-side">
        <Brand />
        <span className="auth-glyph" aria-hidden="true">{LANGUAGE_META[form.selected_language].glyph}</span>
        <div>
          <h2>Just looking around?</h2>
          <p>Skip the form. The demo opens a private workspace with every feature unlocked.</p>
          <button type="button" className="button" disabled={!!guest.starting} onClick={() => guest.start(form.selected_language)}>
            {guest.starting ? <><Loader2 className="spin" size={16} /> Setting up</> : 'Open the demo'}
          </button>
          {guest.error ? <ErrorNote message={guest.error} /> : null}
        </div>
      </aside>

      <main className="auth-main">
        <form onSubmit={submit}>
          <h1>{titles[mode]}</h1>
          {notice ? <p className="notice" role="status">{notice}</p> : null}
          {error ? <ErrorNote message={error} /> : null}
          {mode === 'register' ? <label>Name<input value={form.name} onChange={change('name')} autoComplete="name" required /></label> : null}
          {!resetSent || mode !== 'forgot' ? <label>Email<input type="email" value={form.email} onChange={change('email')} autoComplete="email" required /></label> : null}
          {mode !== 'forgot' ? (
            <label>Password
              <span className="with-icon">
                <input type={showPassword ? 'text' : 'password'} minLength={8} value={form.password} onChange={change('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
                <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
              {mode === 'register' ? <small>At least 8 characters</small> : null}
            </label>
          ) : null}
          {mode === 'forgot' && resetSent ? <>
            <label>Reset code<input value={reset.token} onChange={(event) => setReset({ ...reset, token: event.target.value })} required /></label>
            <label>New password<input type="password" minLength={10} value={reset.password} onChange={(event) => setReset({ ...reset, password: event.target.value })} autoComplete="new-password" required /><small>At least 10 characters</small></label>
          </> : null}
          {mode === 'register' ? (
            <div className="pair">
              <label>Language<select value={form.selected_language} onChange={change('selected_language')}>{Object.entries(LANGUAGE_META).map(([code, item]) => <option key={code} value={code}>{item.name}</option>)}</select></label>
              <label>Your level<select value={form.proficiency} onChange={change('proficiency')}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label>
            </div>
          ) : null}
          <button className="button large" disabled={loading}>
            {loading ? <Loader2 className="spin" size={18} /> : null}
            {mode === 'register' ? 'Create account' : mode === 'login' ? 'Sign in' : resetSent ? 'Change password' : 'Send reset code'}
          </button>
          <p className="switch">
            {mode === 'register' ? <>Already have an account? <button type="button" onClick={() => switchTo('login')}>Sign in</button></>
              : <>New here? <button type="button" onClick={() => switchTo('register')}>Create an account</button></>}
            {mode === 'login' && canReset ? <button type="button" onClick={() => switchTo('forgot')}>Forgot password</button> : null}
          </p>
        </form>
      </main>
    </div>
  )
}
