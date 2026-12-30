import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { ErrorNote, Listen, Loading, Meter } from '../../components/ui'
import { errorMessage, fetchPlacement, submitPlacement } from '../../lib/api'
import { LANGUAGE_META } from '../../lib/languages'
import { useAuthStore } from '../../store/auth'
import { Dashboard, LanguageCode } from '../../types'

const destination = { review: '/app/practice?tool=cards', practice: '/app/practice', lesson: '/app/learn' }

export default function Today({ dashboard, code, onRefresh }: { dashboard: Dashboard; code: LanguageCode; onRefresh: () => Promise<void> }) {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)!
  const { metrics, daily_goal: goal, daily_word: word, adaptive_recommendation: next } = dashboard
  const [placing, setPlacing] = useState(false)

  if (placing) return <Placement onClose={async () => { setPlacing(false); await onRefresh() }} />

  return (
    <div className="today">
      <h1>{user.is_guest ? `Your ${LANGUAGE_META[code].name} today` : `${user.name.split(' ')[0]}, your ${LANGUAGE_META[code].name} today`}</h1>

      <section className="next">
        <div>
          <h2>{next.action.title}</h2>
          <p>{next.reason}</p>
          <button type="button" className="button" onClick={() => navigate(destination[next.action.type])}>
            {next.action.type === 'review' ? `Review ${metrics.due_reviews} ${metrics.due_reviews === 1 ? 'card' : 'cards'}` : next.action.type === 'lesson' ? 'Open lessons' : 'Start practising'}
          </button>
        </div>
        <span className="next-glyph" aria-hidden="true">{LANGUAGE_META[code].glyph}</span>
      </section>

      <div className="today-grid">
        <section className="word">
          <h2>Word of the day</h2>
          <p className="big-word" lang={code}>{word.word} <Listen text={word.word} code={code} /></p>
          <p>{word.meaning}{word.romanization ? <>, said <em>{word.romanization}</em></> : null}</p>
        </section>

        <section>
          <h2>Daily goal</h2>
          <p className="goal"><b>{Math.min(goal.done, goal.target)}</b> of {goal.target} activities</p>
          <div className="pips" aria-hidden="true">{Array.from({ length: goal.target }, (_, index) => <i key={index} className={index < goal.done ? 'on' : ''} />)}</div>
          <p>{goal.done >= goal.target ? 'Done for today. Anything more is a bonus.' : 'A lesson, an exercise, a card or a tutor message each count as one.'}</p>
        </section>

        <section className="wide">
          <h2>Your skills</h2>
          {metrics.scored_activities ? (
            <div className="meters">{dashboard.mastery.filter((item) => item.attempts).map((item) => <Meter key={item.skill} label={item.skill} value={item.mastery} />)}</div>
          ) : <p>Nothing scored yet. Do one exercise and your first skill shows up here.</p>}
        </section>

        <section className="wide placement-offer">
          <div>
            <h2>{user.placement_score == null ? 'Not sure where to start?' : `You placed at ${user.cefr_level}`}</h2>
            <p>{user.placement_score == null ? 'Six questions, about two minutes. It sets your level and the difficulty of your practice.' : `You scored ${user.placement_score}%. Retake it any time in any language.`}</p>
          </div>
          <button type="button" className="button quiet" onClick={() => setPlacing(true)}>{user.placement_score == null ? 'Check my level' : 'Retake the check'}</button>
        </section>
      </div>
    </div>
  )
}

interface Question { id: string; level: string; prompt: string; options: string[] }
interface Result { score: number; cefr_level: string; review: { id: string; prompt: string; answer: string; correct: boolean }[] }

function Placement({ onClose }: { onClose: () => Promise<void> }) {
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [asked, setAsked] = useState(false)

  const load = () => { setAsked(true); setError(''); fetchPlacement().then((data) => setQuestions(data.questions)).catch((err) => setError(errorMessage(err))) }
  if (!asked) load()

  const index = Object.keys(answers).length
  const question = questions?.[index]

  const answer = async (option: string) => {
    if (!question) return
    const updated = { ...answers, [question.id]: option }
    setAnswers(updated)
    if (Object.keys(updated).length === questions!.length) await finish(updated)
  }
  const finish = async (final: Record<string, string>) => {
    setBusy(true); setError('')
    try { setResult(await submitPlacement(final)) } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }

  return (
    <section className="placement">
      <button type="button" className="link" onClick={() => onClose()}>Back to today</button>
      {error ? <ErrorNote message={error} onRetry={() => (questions ? finish(answers) : load())} /> : null}
      {result ? <>
        <h1>You are at {result.cefr_level}</h1>
        <p>You got {result.review.filter((item) => item.correct).length} of {result.review.length} right. This is a quick product check, not an official exam.</p>
        <ul className="placement-review">{result.review.map((item) => <li key={item.id} className={item.correct ? 'right' : 'wrong'}><span>{item.prompt}</span><b>{item.correct ? 'Correct' : `Answer: ${item.answer}`}</b></li>)}</ul>
        <button type="button" className="button" onClick={() => onClose()}>Continue at {result.cefr_level}</button>
      </> : question ? <>
        <p>Question {index + 1} of {questions!.length}</p>
        <h1>{question.prompt}</h1>
        <div className="options">{question.options.map((option) => <button key={option} type="button" onClick={() => answer(option)}>{option}</button>)}</div>
        <button type="button" className="link" onClick={() => answer('skip')}>I do not know this one</button>
      </> : error ? null : busy || questions ? <p className="loading"><Loader2 className="spin" size={18} /> Working out your level</p> : <Loading label="Loading questions" />}
    </section>
  )
}
