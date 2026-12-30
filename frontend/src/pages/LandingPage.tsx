import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Brand, ErrorNote, Listen } from '../components/ui'
import { LANGUAGE_META } from '../lib/languages'
import { useGuest } from '../lib/useGuest'
import { useAuthStore } from '../store/auth'
import { LanguageCode } from '../types'

const phrases: Record<LanguageCode, { ask: string; answer: string; roman: string; note: string }> = {
  hi: {
    ask: 'How do I ask for water politely?',
    answer: 'क्या मुझे पानी मिल सकता है?',
    roman: 'kya mujhe paani mil sakta hai?',
    note: 'A polite request suitable for restaurants and everyday conversation.',
  },
  ja: {
    ask: 'How do I ask where the station is?',
    answer: '駅はどこですか。',
    roman: 'eki wa doko desu ka',
    note: 'は marks the topic of the sentence and is pronounced “wa”.',
  },
  de: {
    ask: 'How do I order a coffee?',
    answer: 'Ich möchte einen Kaffee.',
    roman: '',
    note: 'Kaffee is masculine, so “ein” becomes “einen” as the object.',
  },
}

const codes = Object.keys(LANGUAGE_META) as LanguageCode[]

export default function LandingPage() {
  const user = useAuthStore((state) => state.user)
  const guest = useGuest()
  const [code, setCode] = useState<LanguageCode>('hi')
  const phrase = phrases[code]

  return (
    <div className="landing" data-lang={code}>
      <header className="landing-nav">
        <Brand />
        <nav>
          {user ? <Link to="/app/today" className="button small">Open my workspace</Link> : <>
            <Link to="/auth?mode=login">Sign in</Link>
            <Link to="/auth" className="button small quiet">Create account</Link>
          </>}
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <h1>Learn Hindi, Japanese or German with an AI tutor.</h1>
            <p>An AI language tutor with live conversation, sentence correction, pronunciation scoring, translation and personalised review.</p>
            <div className="picker" role="radiogroup" aria-label="Language to try">
              {codes.map((item) => (
                <button key={item} type="button" role="radio" aria-checked={code === item} onClick={() => setCode(item)}>
                  <span aria-hidden="true">{LANGUAGE_META[item].glyph}</span>{LANGUAGE_META[item].name}
                </button>
              ))}
            </div>
            <button type="button" className="button large" disabled={!!guest.starting} onClick={() => guest.start(code)}>
              {guest.starting ? <><Loader2 className="spin" size={18} /> Setting up your workspace</> : `Try the ${LANGUAGE_META[code].name} demo`}
            </button>
            <p className="fine">Demo workspace with sample activity. No account required.</p>
            {guest.error ? <ErrorNote message={guest.error} onRetry={() => guest.start(code)} /> : null}
          </div>
          <img className="hero-art" src="/language-portal-hero.webp" width="1100" height="1100" alt="A glass ring of speech bubbles carrying Hindi, Japanese and German letters" />
        </section>

        <section className="exchange" aria-label="AI tutor preview">
          <h2>AI tutor</h2>
          <div className="exchange-thread" key={code}>
            <p className="bubble mine">{phrase.ask}</p>
            <div className="bubble theirs">
              <strong lang={code}>{phrase.answer}</strong> <Listen text={phrase.answer} code={code} />
              {phrase.roman ? <em>{phrase.roman}</em> : null}
              <p>{phrase.note}</p>
            </div>
          </div>
        </section>

        <section className="what">
          <h2>Features</h2>
          <dl>
            <div><dt>AI tutor</dt><dd>Conversational practice with context, corrections and explanations in English.</dd></div>
            <div><dt>Pronunciation</dt><dd>Record a phrase and receive a score with word by word results.</dd></div>
            <div><dt>Memory cards</dt><dd>Vocabulary is scheduled for review with the SM-2 spaced repetition algorithm.</dd></div>
            <div><dt>Listening</dt><dd>Audio exercises at normal and slow speed with comprehension questions.</dd></div>
            <div><dt>Translation</dt><dd>Translate English text with pronunciation, usage details and one click saving to your deck.</dd></div>
            <div><dt>Progress tracking</dt><dd>Accuracy, daily activity, streaks and average scores for each skill.</dd></div>
          </dl>
        </section>

        <section className="built">
          <h2>Technology</h2>
          <p>React, TypeScript, Python, FastAPI and PostgreSQL, with language and speech models on Groq. Built by Atharva Salunke.</p>
          <p><a href="https://github.com/Ath7rva/lingualeap-ai">Source code</a> <a href="https://lingualeap-api.vercel.app/docs">API documentation</a></p>
        </section>
      </main>
    </div>
  )
}
