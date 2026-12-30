import { useCallback, useEffect, useRef, useState } from 'react'
import { Headphones, Loader2, Mic, Square, Volume2 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'

import { ErrorNote, Listen, Loading } from '../../components/ui'
import {
  buildPractice, errorMessage, fetchExercises, fetchListening, fetchReviews, scorePronunciation,
  submitExercise, submitGeneratedExercise, submitListening, submitReview, translateText,
} from '../../lib/api'
import { LANGUAGE_META, speak } from '../../lib/languages'
import { Dashboard, Exercise, LanguageCode, ReviewItem } from '../../types'

interface ToolProps { code: LanguageCode; onProgress: () => Promise<void> }

const tools = { exercises: 'Exercises', cards: 'Cards', speaking: 'Speaking', listening: 'Listening', translate: 'Translate' }
type Tool = keyof typeof tools

export default function Practice({ code, dashboard, onProgress }: ToolProps & { dashboard: Dashboard }) {
  const [params, setParams] = useSearchParams()
  const requested = params.get('tool') as Tool
  const tool: Tool = requested in tools ? requested : 'exercises'
  const due = dashboard.metrics.due_reviews
  return (
    <div className="practice">
      <h1>Practice</h1>
      <div className="tabs" role="tablist">
        {(Object.keys(tools) as Tool[]).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={tool === id} onClick={() => setParams({ tool: id }, { replace: true })}>
            {tools[id]}{id === 'cards' && due ? <b>{due}</b> : null}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tool === 'exercises' && <Exercises code={code} onProgress={onProgress} />}
        {tool === 'cards' && <Cards code={code} onProgress={onProgress} />}
        {tool === 'speaking' && <Speaking code={code} dashboard={dashboard} onProgress={onProgress} />}
        {tool === 'listening' && <Listening code={code} onProgress={onProgress} />}
        {tool === 'translate' && <Translate code={code} onProgress={onProgress} />}
      </div>
    </div>
  )
}

function Exercises({ onProgress }: ToolProps) {
  const [items, setItems] = useState<Exercise[] | null>(null)
  const [index, setIndex] = useState(0)
  const [personal, setPersonal] = useState(false)
  const [picked, setPicked] = useState('')
  const [result, setResult] = useState<{ correct: boolean; expected_answer: string; feedback: string; xp_awarded: number } | null>(null)
  const [right, setRight] = useState(0)
  const [busy, setBusy] = useState(false)
  const [building, setBuilding] = useState(false)
  const [error, setError] = useState('')
  const startedAt = useRef(Date.now())

  const begin = (list: Exercise[], fromAi: boolean) => { setItems(list); setPersonal(fromAi); setIndex(0); setRight(0); setResult(null); setPicked(''); startedAt.current = Date.now() }
  const load = useCallback(() => { setError(''); fetchExercises().then((data) => begin(data.exercises, false)).catch((err) => setError(errorMessage(err))) }, [])
  useEffect(load, [load])

  const build = async () => {
    setBuilding(true); setError('')
    try { begin((await buildPractice()).exercises, true) } catch (err) { setError(errorMessage(err)) } finally { setBuilding(false) }
  }
  const check = async (answer: string) => {
    if (!answer.trim() || busy || result) return
    setBusy(true); setPicked(answer); setError('')
    const seconds = Math.max(1, Math.min(3600, Math.round((Date.now() - startedAt.current) / 1000)))
    try {
      const data = await (personal ? submitGeneratedExercise : submitExercise)(items![index].id, answer, seconds)
      setResult(data)
      if (data.correct) setRight((value) => value + 1)
      void onProgress()
    } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  const next = () => { setIndex(index + 1); setResult(null); setPicked(''); startedAt.current = Date.now() }

  if (building) return <Loading label="Writing three exercises around your weakest skills" />
  if (!items) return error ? <ErrorNote message={error} onRetry={load} /> : <Loading label="Loading exercises" />

  const item = items[index]
  if (!item) {
    return (
      <section className="panel finish">
        <h2>{right} of {items.length} right</h2>
        <p>{right === items.length ? 'A clean run. Have the AI write you something new.' : 'The words you missed are waiting in your memory cards.'}</p>
        {error ? <ErrorNote message={error} onRetry={build} /> : null}
        <div className="row"><button type="button" className="button" onClick={build}>Write new exercises for my weak spots</button><button type="button" className="button quiet" onClick={load}>Start over</button></div>
      </section>
    )
  }
  return (
    <section className="panel exercise">
      <div className="panel-head"><span>{index + 1} of {items.length}{personal ? ', written for you by AI' : ''}</span>{!personal ? <button type="button" className="link" onClick={build}>Write exercises for my weak spots</button> : null}</div>
      <h2>{item.prompt}</h2>
      {item.options?.length ? (
        <div className="options">
          {item.options.map((option) => {
            const state = !result ? '' : option === result.expected_answer ? 'right' : option === picked ? 'wrong' : 'dim'
            return <button key={option} type="button" className={state} disabled={busy || !!result} onClick={() => check(option)}>{option}</button>
          })}
        </div>
      ) : (
        <form className="row" onSubmit={(event) => { event.preventDefault(); void check(picked) }}>
          <input value={picked} onChange={(event) => setPicked(event.target.value)} disabled={!!result} aria-label="Your answer" placeholder="English letters are fine" autoFocus />
          <button className="button" disabled={busy || !!result || !picked.trim()}>Check</button>
        </form>
      )}
      {error ? <ErrorNote message={error} /> : null}
      {result ? (
        <div className={`verdict ${result.correct ? 'right' : 'wrong'}`} role="status">
          <p><b>{result.correct ? 'Correct' : `The answer is ${result.expected_answer}`}</b> {result.correct && !personal ? null : result.feedback} {result.xp_awarded ? `${result.xp_awarded} XP` : ''}</p>
          <button type="button" className="button" onClick={next} autoFocus>{index + 1 === items.length ? 'See result' : 'Next'}</button>
        </div>
      ) : null}
    </section>
  )
}

function Cards({ code, onProgress }: ToolProps) {
  const [cards, setCards] = useState<ReviewItem[] | null>(null)
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const load = useCallback(() => fetchReviews().then((data) => { setCards(data); setError('') }).catch((err) => setError(errorMessage(err))), [])
  useEffect(() => { void load() }, [load])

  if (!cards) return error ? <ErrorNote message={error} onRetry={load} /> : <Loading label="Loading your cards" />
  const due = cards.filter((card) => card.due)
  const card = due[0]
  const rate = async (quality: number) => {
    setBusy(true); setError('')
    try { await submitReview(card.id, quality, 10); setShown(false); await load(); void onProgress() } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }

  return (
    <>
      {error ? <ErrorNote message={error} /> : null}
      {card ? (
        <section className="panel card">
          <div className="panel-head"><span>{due.length} left today</span></div>
          <p className="big-word" lang={code}>{card.term} <Listen text={card.term} code={code} /></p>
          {shown ? <>
            <p className="meaning">{card.translation || 'No meaning saved for this card'}</p>
            <p>How well did you know it?</p>
            <div className="row">
              <button type="button" className="button quiet" disabled={busy} onClick={() => rate(1)}>Forgot it</button>
              <button type="button" className="button quiet" disabled={busy} onClick={() => rate(3)}>Took a while</button>
              <button type="button" className="button quiet" disabled={busy} onClick={() => rate(5)}>Easy</button>
            </div>
          </> : <button type="button" className="button" onClick={() => setShown(true)}>Show meaning</button>}
        </section>
      ) : <section className="panel finish"><h2>No cards due</h2><p>{cards.length ? `Next one comes back on ${new Date(`${cards[0].next_review_at}Z`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}.` : 'Finish a lesson, miss an exercise or chat with the tutor and new words land here.'}</p></section>}
      {cards.length ? (
        <details className="deck"><summary>All {cards.length} cards</summary>
          <table className="vocab"><tbody>{cards.map((item) => <tr key={item.id}><th lang={code}>{item.term}</th><td>{item.translation}</td><td>{item.due ? 'due now' : `in ${item.interval_days} ${item.interval_days === 1 ? 'day' : 'days'}`}</td></tr>)}</tbody></table>
        </details>
      ) : null}
    </>
  )
}

const phrases: Record<LanguageCode, string[]> = {
  hi: ['आप कैसे हैं?', 'मेरा नाम आरव है।', 'कृपया मुझे पानी दीजिए।'],
  ja: ['おはようございます。', '駅はどこですか。', '水をください。'],
  de: ['Guten Morgen, wie geht es dir?', 'Ich möchte einen Kaffee.', 'Wo ist der Bahnhof?'],
}

interface SpeechResult { score: number; transcript: string; feedback: string; disclaimer: string; word_feedback: { word: string; status: string; heard?: string }[] }

function Speaking({ code, onProgress }: ToolProps & { dashboard: Dashboard }) {
  const [target, setTarget] = useState(phrases[code][0])
  const [recording, setRecording] = useState(false)
  const [scoring, setScoring] = useState(false)
  const [result, setResult] = useState<SpeechResult | null>(null)
  const [error, setError] = useState('')
  const recorder = useRef<MediaRecorder | null>(null)
  const timer = useRef<number>()

  useEffect(() => () => { window.clearTimeout(timer.current); if (recorder.current?.state === 'recording') { recorder.current.onstop = null; recorder.current.stop() } recorder.current?.stream.getTracks().forEach((track) => track.stop()) }, [])

  const stop = () => { window.clearTimeout(timer.current); if (recorder.current?.state === 'recording') recorder.current.stop() }
  const start = async () => {
    setError(''); setResult(null)
    if (!navigator.mediaDevices || !('MediaRecorder' in window)) { setError('This browser cannot record audio. Try a current version of Chrome, Edge, Firefox or Safari.'); return }
    let stream: MediaStream
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }) } catch { setError('Microphone access is off. Allow it from the address bar, then press record again.'); return }
    const chunks: BlobPart[] = []
    const media = new MediaRecorder(stream)
    const startedAt = Date.now()
    recorder.current = media
    media.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
    media.onstop = async () => {
      setRecording(false)
      stream.getTracks().forEach((track) => track.stop())
      if (Date.now() - startedAt < 600) { setError('That was too short to score. Hold on for the whole phrase.'); return }
      setScoring(true)
      try {
        setResult(await scorePronunciation(new Blob(chunks, { type: media.mimeType }), target, code, Math.max(1, Math.round((Date.now() - startedAt) / 1000))))
        void onProgress()
      } catch (err) { setError(errorMessage(err)) } finally { setScoring(false) }
    }
    media.start()
    setRecording(true)
    timer.current = window.setTimeout(stop, 15000)
  }

  return (
    <section className="panel speaking">
      <h2>Read this out loud</h2>
      <p className="big-word" lang={code}>{target || 'Type a phrase below'}</p>
      <div className="chips">{phrases[code].map((item) => <button key={item} type="button" aria-pressed={target === item} disabled={recording || scoring} onClick={() => { setTarget(item); setResult(null) }}>{item}</button>)}</div>
      <label>Or your own phrase<input value={target} maxLength={200} disabled={recording || scoring} onChange={(event) => { setTarget(event.target.value); setResult(null) }} /></label>
      <div className="row">
        <button type="button" className="button quiet" disabled={!target.trim() || recording} onClick={() => { if (!speak(target, code)) setError('This browser cannot read text aloud.') }}><Volume2 size={17} /> Hear it</button>
        <button type="button" className={`button ${recording ? 'recording' : ''}`} disabled={!target.trim() || scoring} onClick={recording ? stop : start}>
          {scoring ? <><Loader2 className="spin" size={17} /> Listening back</> : recording ? <><Square size={15} /> Stop and score</> : <><Mic size={17} /> Record</>}
        </button>
      </div>
      {error ? <ErrorNote message={error} /> : null}
      {result ? (
        <div className="speech-result" role="status">
          <h3>{result.score}% understood</h3>
          <p>{result.feedback} Heard: <span lang={code}>{result.transcript || 'nothing clear'}</span></p>
          <div className="words">{result.word_feedback.map((word, index) => <span key={index} className={word.status} title={word.status}>{word.word}{word.heard ? <small>heard {word.heard}</small> : null}</span>)}</div>
          <small>{result.disclaimer}</small>
        </div>
      ) : null}
    </section>
  )
}

interface Clip { id: string; cefr: string; question: string; options: string[]; text: string; romanization: string; audio_url: string }

function Listening({ code, onProgress }: ToolProps) {
  const [clips, setClips] = useState<Clip[] | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(() => { setError(''); fetchListening().then((data) => setClips(data.exercises)).catch((err) => setError(errorMessage(err))) }, [])
  useEffect(load, [load])
  if (!clips) return error ? <ErrorNote message={error} onRetry={load} /> : <Loading label="Loading clips" />
  return <div className="clips">{clips.map((clip) => <ClipCard key={clip.id} clip={clip} code={code} onProgress={onProgress} />)}</div>
}

function ClipCard({ clip, code, onProgress }: { clip: Clip } & ToolProps) {
  const audio = useRef<HTMLAudioElement>(null)
  const [plays, setPlays] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [picked, setPicked] = useState('')
  const [result, setResult] = useState<{ correct: boolean; score: number; answer: string } | null>(null)
  const [error, setError] = useState('')
  const play = async (rate: number) => {
    if (!audio.current) return
    audio.current.playbackRate = rate
    audio.current.currentTime = 0
    try { await audio.current.play(); setPlays((value) => value + 1); setError('') } catch { setError('The clip could not play. Check your sound settings and try again.') }
  }
  const answer = async (option: string) => {
    setPicked(option); setError('')
    try {
      setResult(await submitListening({ exercise_id: clip.id, answer: option, playback_count: Math.min(20, Math.max(1, plays)), transcript_revealed: revealed }))
      void onProgress()
    } catch (err) { setPicked(''); setError(errorMessage(err)) }
  }
  return (
    <section className="panel">
      <audio ref={audio} src={clip.audio_url} preload="auto" />
      <div className="panel-head"><span>Level {clip.cefr}</span></div>
      <h2>{clip.question}</h2>
      <div className="row">
        <button type="button" className="button" onClick={() => play(1)}><Headphones size={17} /> Play</button>
        <button type="button" className="button quiet" onClick={() => play(0.7)}>Play slowly</button>
        {!revealed && !result ? <button type="button" className="link" onClick={() => setRevealed(true)}>Show transcript, costs 15 points</button> : null}
      </div>
      {revealed || result ? <p className="transcript"><strong lang={code}>{clip.text}</strong>{clip.romanization ? <em>{clip.romanization}</em> : null}</p> : null}
      <div className="options">
        {clip.options.map((option) => {
          const state = !result ? '' : option === result.answer ? 'right' : option === picked ? 'wrong' : 'dim'
          return <button key={option} type="button" className={state} disabled={!plays || !!picked} onClick={() => answer(option)}>{option}</button>
        })}
      </div>
      {!plays ? <p className="fine">Play the clip to unlock the answers.</p> : null}
      {error ? <ErrorNote message={error} /> : null}
      {result ? <p role="status"><b>{result.correct ? 'Correct' : 'Not quite'}</b>, {result.score} points</p> : null}
    </section>
  )
}

function Translate({ code, onProgress }: ToolProps) {
  const name = LANGUAGE_META[code].name
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ translation: string; romanization: string; cultural_note: string } | null>(null)
  const run = async () => {
    if (!text.trim() || busy) return
    setBusy(true); setError(''); setResult(null)
    try { setResult(await translateText(text, code, 10)); void onProgress() } catch (err) { setError(errorMessage(err)) } finally { setBusy(false) }
  }
  return (
    <section className="panel">
      <form onSubmit={(event) => { event.preventDefault(); void run() }}>
        <label>English<textarea rows={3} maxLength={500} value={text} onChange={(event) => setText(event.target.value)} placeholder="Could you speak a little slower?" /></label>
        <button className="button" disabled={busy || !text.trim()}>{busy ? <Loader2 className="spin" size={17} /> : null} Translate to {name}</button>
      </form>
      {error ? <ErrorNote message={error} onRetry={run} /> : null}
      {result ? (
        <div className="translation" role="status">
          <p className="big-word" lang={code}>{result.translation} <Listen text={result.translation} code={code} /></p>
          {result.romanization ? <em>{result.romanization}</em> : null}
          {result.cultural_note ? <p>{result.cultural_note}</p> : null}
          <small>Saved to your cards. Translating earns no XP, since the machine did the work.</small>
        </div>
      ) : null}
    </section>
  )
}
