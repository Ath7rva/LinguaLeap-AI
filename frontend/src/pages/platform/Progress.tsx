import { useCallback, useEffect, useState } from 'react'

import { ErrorNote, Loading, Meter } from '../../components/ui'
import { errorMessage, fetchAnalytics } from '../../lib/api'
import { Analytics } from '../../types'

export default function Progress() {
  const [data, setData] = useState<Analytics | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(() => { setError(''); fetchAnalytics().then(setData).catch((err) => setError(errorMessage(err))) }, [])
  useEffect(load, [load])
  if (!data) return error ? <ErrorNote message={error} onRetry={load} /> : <Loading label="Adding up your week" />

  const busiest = Math.max(1, ...data.daily_activity.map((day) => day.activities))
  const { metrics } = data
  return (
    <div className="progress">
      <h1>Progress</h1>
      {data.includes_sample_data ? <p className="fine">Includes the sample week that came with this demo. Anything you do is added to it.</p> : null}
      <dl className="figures">
        <div><dt>Answers right</dt><dd>{metrics.scored_activities ? `${Math.round(metrics.accuracy)}%` : 'None yet'}</dd><span>{data.correct} right, {data.incorrect} to revisit</span></div>
        <div><dt>Lessons done</dt><dd>{metrics.completed_lessons} of {metrics.total_lessons}</dd><span>in this language</span></div>
        <div><dt>Activities</dt><dd>{metrics.total_interactions}</dd><span>all time</span></div>
      </dl>
      <section className="panel">
        <h2>Last seven days</h2>
        <div className="week" role="img" aria-label={data.daily_activity.map((day) => `${day.date}: ${day.activities} activities`).join(', ')}>
          {data.daily_activity.map((day) => (
            <div key={day.date} title={day.average_score == null ? 'No scored activity' : `Average score ${day.average_score}%`}>
              <b>{day.activities || ''}</b><i style={{ height: `${(day.activities / busiest) * 100}%` }} />
              <span>{new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="panel">
        <h2>Average score by skill</h2>
        {data.skill_scores.length ? <div className="meters">{[...data.skill_scores].sort((a, b) => a.score - b.score).map((item) => <Meter key={item.skill} label={item.skill} value={item.score} note={`${item.score}%, ${item.n} ${item.n === 1 ? 'answer' : 'answers'}`} />)}</div> : <p>Do a few exercises and your weakest skill rises to the top of this list.</p>}
        <p className="fine">Only answers that can be right or wrong count. Reading lessons and translating do not.</p>
      </section>
    </div>
  )
}
