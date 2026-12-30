import { useEffect, useRef, useState } from 'react'
import { Loader2, Send } from 'lucide-react'

import { ErrorNote } from '../../components/ui'
import { errorMessage, sendTutorMessage } from '../../lib/api'
import { LANGUAGE_META } from '../../lib/languages'
import { LanguageCode } from '../../types'

interface Message { from: 'me' | 'tutor'; text: string; correction?: string; score?: number | null; xp?: number; word?: string }

const starters: Record<LanguageCode, string[]> = {
  hi: ['How do I introduce myself?', 'मैं ठीक हूँ', 'Correct this: मेरा किताब'],
  ja: ['How do I introduce myself?', '私は学生です', 'When do I use は and を?'],
  de: ['How do I introduce myself?', 'Ich möchte ein Kaffee', 'When is it der, die or das?'],
}

export default function Tutor({ code, onProgress }: { code: LanguageCode; onProgress: () => Promise<void> }) {
  const name = LANGUAGE_META[code].name
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [skill, setSkill] = useState('vocabulary')
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<{ text: string; reason: string } | null>(null)
  const sentAt = useRef(Date.now())
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [messages, sending, failed])

  const send = async (text: string, retry = false) => {
    text = text.trim()
    if (!text || sending) return
    if (!retry) setMessages((items) => [...items, { from: 'me', text }])
    setInput(''); setFailed(null); setSending(true)
    try {
      const data = await sendTutorMessage({
        message: text, language_code: code, skill,
        engagement_seconds: Math.max(1, Math.min(3600, Math.round((Date.now() - sentAt.current) / 1000))),
      })
      sentAt.current = Date.now()
      setMessages((items) => [...items, {
        from: 'tutor', text: data.reply, correction: data.correction, score: data.score, xp: data.xp_awarded,
        word: data.vocab_term && data.vocab_meaning ? `${data.vocab_term}, ${data.vocab_meaning}` : '',
      }])
      void onProgress()
    } catch (err) {
      setFailed({ text, reason: errorMessage(err) })
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="tutor">
      <header>
        <h1>{name} tutor</h1>
        <label>Focus on
          <select value={skill} onChange={(event) => setSkill(event.target.value)}>
            <option value="vocabulary">vocabulary</option><option value="grammar">grammar</option><option value="writing">writing</option>
          </select>
        </label>
      </header>

      <div className="thread" aria-live="polite">
        {!messages.length ? (
          <div className="thread-empty">
            <p>Ask a question in English, or write in {name} and get corrected. You are only scored when you try {name} yourself.</p>
            <div>{starters[code].map((item) => <button key={item} type="button" onClick={() => send(item)}>{item}</button>)}</div>
          </div>
        ) : null}
        {messages.map((message, index) => (
          <div key={index} className={`bubble ${message.from === 'me' ? 'mine' : 'theirs'}`}>
            <p>{message.text}</p>
            {message.correction ? <p className="correction"><b>Correction</b> {message.correction}</p> : null}
            {message.from === 'tutor' && (message.score != null || message.word) ? (
              <footer>
                {message.score != null ? <span>Your {name}: {message.score}%, {message.xp} XP</span> : null}
                {message.word ? <span>Saved to cards: {message.word}</span> : null}
              </footer>
            ) : null}
          </div>
        ))}
        {sending ? <div className="bubble theirs typing"><Loader2 className="spin" size={16} /> Writing a reply</div> : null}
        {failed ? <ErrorNote message={failed.reason} onRetry={() => send(failed.text, true)} /> : null}
        <div ref={end} />
      </div>

      <form className="composer" onSubmit={(event) => { event.preventDefault(); void send(input) }}>
        <textarea
          rows={2} maxLength={1200} value={input} aria-label={`Message your ${name} tutor`} placeholder={`Write in English or ${name}`}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(input) } }}
        />
        <button type="submit" className="button" aria-label="Send" disabled={sending || !input.trim()}><Send size={18} /></button>
      </form>
    </div>
  )
}
