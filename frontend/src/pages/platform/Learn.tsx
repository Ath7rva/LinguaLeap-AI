import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Loader2, Lock } from 'lucide-react'

import { ErrorNote, Listen, Loading } from '../../components/ui'
import { completeLesson, errorMessage, fetchCurriculum, fetchLesson } from '../../lib/api'
import { CurriculumLevel, LanguageCode, Lesson } from '../../types'

export default function Learn({ code, onProgress }: { code: LanguageCode; onProgress: () => Promise<void> }) {
  const [levels, setLevels] = useState<CurriculumLevel[] | null>(null)
  const [open, setOpen] = useState<Lesson | null>(null)
  const [opening, setOpening] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(() => fetchCurriculum().then((data) => { setLevels(data.levels); setError('') }).catch((err) => setError(errorMessage(err))), [])
  useEffect(() => { void load() }, [load])

  const show = async (lesson: Lesson) => {
    setOpening(lesson.id); setError('')
    try { setOpen({ ...(await fetchLesson(lesson.id)).lesson, completed: lesson.completed }) } catch (err) { setError(errorMessage(err)) } finally { setOpening('') }
  }

  if (open) return <LessonView lesson={open} code={code} onClose={() => setOpen(null)} onDone={async () => { await Promise.all([load(), onProgress()]); setOpen(null) }} />
  if (!levels) return error ? <ErrorNote message={error} onRetry={load} /> : <Loading label="Loading lessons" />

  const lessons = levels.flatMap((level) => level.lessons)
  return (
    <div className="learn">
      <h1>Lessons</h1>
      {error ? <ErrorNote message={error} /> : null}
      {levels.map((level) => (
        <section key={level.level} className="level">
          <header><b>{level.cefr}</b><div><h2>{level.title}</h2><p>{level.description}</p></div><span>{level.completed_count} of {level.lessons.length} done</span></header>
          <ol>
            {level.lessons.map((lesson) => {
              const before = lessons.find((item) => item.id === lesson.prerequisite)
              const locked = !!before && !before.completed
              return (
                <li key={lesson.id}>
                  <button type="button" disabled={locked || !!opening} onClick={() => show(lesson)}>
                    <span className={`state ${lesson.completed ? 'done' : ''}`}>{opening === lesson.id ? <Loader2 className="spin" size={16} /> : lesson.completed ? <Check size={16} /> : locked ? <Lock size={14} /> : null}</span>
                    <span className="lesson-name"><strong>{lesson.title}</strong><small>{locked ? `Finish “${before!.title}” first` : lesson.objective}</small></span>
                    <span className="xp">{lesson.xp} XP</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}

function LessonView({ lesson, code, onClose, onDone }: { lesson: Lesson; code: LanguageCode; onClose: () => void; onDone: () => Promise<void> }) {
  const startedAt = useRef(Date.now())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { window.scrollTo(0, 0) }, [])

  const finish = async () => {
    setSaving(true); setError('')
    try {
      await completeLesson(lesson.id, Math.max(1, Math.min(3600, Math.round((Date.now() - startedAt.current) / 1000))))
      await onDone()
    } catch (err) { setError(errorMessage(err)); setSaving(false) }
  }

  return (
    <article className="lesson">
      <button type="button" className="link" onClick={onClose}>Back to lessons</button>
      <h1>{lesson.title}</h1>
      <p className="lead">{lesson.objective}</p>
      <p>{lesson.explanation}</p>
      <h2>Practice phrases</h2>
      <ul className="examples">
        {lesson.examples.map((item) => <li key={item.target}><Listen text={item.target} code={code} /><div><strong lang={code}>{item.target}</strong><em>{item.romanization}</em><span>{item.meaning}</span></div></li>)}
      </ul>
      <h2>Vocabulary</h2>
      <p>Added to your memory cards when you complete the lesson.</p>
      <table className="vocab"><tbody>{lesson.vocabulary.map((item) => <tr key={item.term}><th lang={code}>{item.term}</th><td><em>{item.romanization}</em></td><td>{item.meaning}</td></tr>)}</tbody></table>
      {error ? <ErrorNote message={error} /> : null}
      <button type="button" className="button large" disabled={saving} onClick={lesson.completed ? onClose : finish}>
        {saving ? <Loader2 className="spin" size={18} /> : null}{lesson.completed ? 'Back to lessons' : `Finish lesson, earn ${lesson.xp} XP`}
      </button>
    </article>
  )
}
