import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { ErrorNote } from '../../components/ui'
import { deleteAccount, errorMessage, exportAccount, fetchSessions, logoutAll, updateConsent } from '../../lib/api'
import { useAuthStore } from '../../store/auth'

interface Session { id: string; user_agent: string; created_at: string; active: boolean }

const browserName = (agent: string) => ['Edg', 'Firefox', 'Chrome', 'Safari'].find((name) => agent.includes(name))?.replace('Edg', 'Edge') || 'Unknown browser'

export default function Account({ onLeave }: { onLeave: () => Promise<void> }) {
  const navigate = useNavigate()
  const { user, setUser, logout } = useAuthStore()
  const [sessions, setSessions] = useState<Session[]>([])
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { fetchSessions().then((rows: Session[]) => setSessions(rows.filter((row) => row.active))).catch((err) => setError(errorMessage(err))) }, [])
  const attempt = async (action: () => Promise<unknown>) => { setError(''); try { await action() } catch (err) { setError(errorMessage(err)) } }

  const download = () => attempt(async () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(await exportAccount(), null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url; link.download = 'lingualeap-my-data.json'; link.click()
    URL.revokeObjectURL(url)
  })
  const remove = () => attempt(async () => { await deleteAccount(); logout(); navigate('/') })
  const everywhere = () => attempt(async () => { await logoutAll(); logout(); navigate('/auth?mode=login') })
  const consent = () => attempt(async () => setUser((await updateConsent(!user!.research_consent)).user))
  if (!user) return null

  return (
    <div className="account">
      <h1>Account</h1>
      {error ? <ErrorNote message={error} /> : null}
      <section className="panel"><h2>{user.is_guest ? 'Demo workspace' : user.name}</h2><p>{user.is_guest ? 'This workspace has no email or password. Leave it and it is gone for you; the server deletes it within a day or so.' : user.email}</p><button type="button" className="button quiet" onClick={onLeave}>{user.is_guest ? 'Leave demo' : 'Sign out'}</button></section>
      <section className="panel"><h2>Your data</h2><p>Download everything stored about your learning, or delete it for good.</p>
        <div className="row"><button type="button" className="button quiet" onClick={download}>Download my data</button>
          {confirming ? <><button type="button" className="button danger" onClick={remove}>Yes, delete everything</button><button type="button" className="link" onClick={() => setConfirming(false)}>Keep it</button></> : <button type="button" className="button quiet" onClick={() => setConfirming(true)}>Delete my account</button>}</div>
      </section>
      {!user.is_guest ? <>
        <section className="panel"><h2>Signed in on</h2><ul>{sessions.map((row) => <li key={row.id}>{browserName(row.user_agent)}, since {new Date(`${row.created_at}Z`).toLocaleDateString()}</li>)}</ul><button type="button" className="button quiet" onClick={everywhere}>Sign out everywhere</button></section>
        <section className="panel"><h2>Learning study</h2><p>Optional. Shares anonymised practice results to compare teaching methods. Some participants get a scripted tutor instead of the AI.</p><button type="button" className="button quiet" onClick={consent}>{user.research_consent ? 'Leave the study' : 'Join the study'}</button></section>
      </> : null}
    </div>
  )
}
