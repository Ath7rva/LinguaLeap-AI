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
    note: 'Literally “can I get water?”. It is polite enough for a restaurant or a friend’s home.',
  },
  ja: {
    ask: 'How do I ask where the station is?',
    answer: '駅はどこですか。',
    roman: 'eki wa doko desu ka',
    note: 'は marks the station as the topic. Here it is pronounced “wa”, not “ha”.',
  },
  de: {
    ask: 'How do I order a coffee?',
    answer: 'Ich möchte einen Kaffee.',
    roman: '',
    note: 'Kaffee is masculine, so “ein” becomes “einen” when it is the thing you want.',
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
            <h1>Say it in Hindi, Japanese or German.</h1>
            <p>An AI tutor that answers what you actually ask, corrects your sentences, scores your speaking, and brings words back right before you forget them.</p>
            <div className="picker" role="radiogroup" aria-label="Language to try">
              {codes.map((item) => (
                <button key={item} type="button" role="radio" aria-checked={code === item} onClick={() => setCode(item)}>
                  <span aria-hidden="true">{LANGUAGE_META[item].glyph}</span>{LANGUAGE_META[item].name}
                </button>
              ))}
            </div>
            <button type="button" className="button large" disabled={!!guest.starting} onClick={() => guest.start(code)}>
              {guest.starting ? <><Loader2 className="spin" size={18} /> Setting up your workspace</> : `Try ${LANGUAGE_META[code].name} without an account`}
            </button>
            <p className="fine">Opens a private demo workspace with a week of sample activity. It is deleted after 24 hours.</p>
            {guest.error ? <ErrorNote message={guest.error} onRetry={() => guest.start(code)} /> : null}
          </div>
          <img className="hero-art" src="/language-portal-hero.webp" width="1100" height="1100" alt="A glass ring of speech bubbles carrying Hindi, Japanese and German letters" />
        </section>

        <section className="exchange" aria-label="Example lesson">
          <h2>One question turns into a lesson</h2>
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
          <h2>What is inside</h2>
          <dl>
            <div><dt>Tutor</dt><dd>Chat in either language. It remembers the last few turns, fixes mistakes and only scores you when you try the language yourself.</dd></div>
            <div><dt>Speaking</dt><dd>Record a phrase. Whisper transcribes it and you see which words came through and which did not.</dd></div>
            <div><dt>Memory cards</dt><dd>New words join a review deck. The SM-2 algorithm spaces each card by how well you knew it.</dd></div>
            <div><dt>Listening</dt><dd>Recorded clips at normal and slow speed. Peeking at the transcript costs you points.</dd></div>
          </dl>
        </section>

        <section className="built">
          <h2>How it is built</h2>
          <p>React and TypeScript on the front, FastAPI and PostgreSQL behind it, with language models and Whisper served by Groq. Built by Atharva Salunke.</p>
          <p><a href="https://github.com/Ath7rva/lingualeap-ai">Read the code</a> <a href="https://lingualeap-api.vercel.app/docs">Browse the API</a></p>
        </section>
      </main>
    </div>
  )
}
