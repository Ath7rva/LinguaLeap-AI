import { useCallback, useEffect, useState } from 'react'
import { BarChart3, BookOpen, FlaskConical, Home, LogOut, MessageCircle, PenLine, Settings } from 'lucide-react'
import { Navigate, NavLink, useNavigate, useParams } from 'react-router-dom'

import { Brand, ErrorNote, Loading } from '../components/ui'
import { errorMessage, fetchBootstrap, selectLanguage, signOut } from '../lib/api'
import { LANGUAGE_META } from '../lib/languages'
import { useAuthStore } from '../store/auth'
import { Dashboard, LanguageCode } from '../types'
import Account from './platform/Account'
import Learn from './platform/Learn'
import Practice from './platform/Practice'
import Progress from './platform/Progress'
import Research from './platform/Research'
import Today from './platform/Today'
import Tutor from './platform/Tutor'

const sections = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'learn', label: 'Lessons', icon: BookOpen },
  { id: 'tutor', label: 'Tutor', icon: MessageCircle },
  { id: 'practice', label: 'Practice', icon: PenLine },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
]

export default function PlatformPage() {
  const navigate = useNavigate()
  const { section = 'today' } = useParams()
  const { user, setUser, logout } = useAuthStore()
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [error, setError] = useState('')
  const [switching, setSwitching] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const data = await fetchBootstrap()
      setUser(data.user)
      setDashboard(data.dashboard)
      setError('')
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [setUser])

  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => { window.scrollTo(0, 0) }, [section])

  const chooseLanguage = async (code: LanguageCode) => {
    if (code === user?.selected_language) return
    setSwitching(true)
    try {
      await selectLanguage(code)
      await refresh()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSwitching(false)
    }
  }

  const leave = async () => {
    const token = localStorage.getItem('refresh_token')
    if (token) await signOut(token).catch(() => undefined)
    logout()
    navigate('/')
  }

  if (!user) return <Navigate to="/auth" replace />
  const code = user.selected_language
  const nav = user.role === 'researcher' ? [...sections, { id: 'research', label: 'Research', icon: FlaskConical }] : sections
  if (![...nav.map((item) => item.id), 'account'].includes(section)) return <Navigate to="/app/today" replace />

  return (
    <div className="app" data-lang={code}>
      <aside className="rail">
        <Brand to="/app/today" />
        <nav aria-label="Main">
          {nav.map(({ id, label, icon: Icon }) => <NavLink key={id} to={`/app/${id}`}><Icon size={19} /><span>{label}</span></NavLink>)}
        </nav>
        <div className="rail-foot">
          <NavLink to="/app/account"><Settings size={19} /><span>Account</span></NavLink>
          <button type="button" onClick={leave}><LogOut size={19} /><span>{user.is_guest ? 'Leave demo' : 'Sign out'}</span></button>
        </div>
      </aside>

      <div className="stage">
        <header className="topbar">
          <div className="language-switch" role="radiogroup" aria-label="Learning language">
            {(Object.keys(LANGUAGE_META) as LanguageCode[]).map((item) => (
              <button key={item} type="button" role="radio" aria-checked={item === code} disabled={switching} onClick={() => chooseLanguage(item)}>
                <span aria-hidden="true">{LANGUAGE_META[item].glyph}</span><b>{LANGUAGE_META[item].name}</b>
              </button>
            ))}
          </div>
          <dl className="totals">
            <div><dt>Level</dt><dd>{user.cefr_level}</dd></div>
            <div><dt>Streak</dt><dd>{user.streak} {user.streak === 1 ? 'day' : 'days'}</dd></div>
            <div><dt>XP</dt><dd>{user.xp}</dd></div>
          </dl>
          <NavLink to="/app/account" className="account-link" aria-label="Account"><Settings size={19} /></NavLink>
        </header>

        {user.is_guest ? <p className="guest-bar">Private demo with a week of sample activity. Deleted after 24 hours.</p> : null}
        {error ? <ErrorNote message={error} onRetry={refresh} /> : null}
        {!dashboard ? (error ? null : <Loading label="Loading your workspace" />) : (
          <main key={`${section}-${dashboard.language.code}`}>
            {section === 'today' && <Today dashboard={dashboard} code={code} onRefresh={refresh} />}
            {section === 'learn' && <Learn code={code} onProgress={refresh} />}
            {section === 'tutor' && <Tutor code={code} onProgress={refresh} />}
            {section === 'practice' && <Practice code={code} dashboard={dashboard} onProgress={refresh} />}
            {section === 'progress' && <Progress />}
            {section === 'account' && <Account onLeave={leave} />}
            {section === 'research' && user.role === 'researcher' && <Research />}
          </main>
        )}
      </div>
    </div>
  )
}
