import { LanguageCode } from '../types'

export const LANGUAGE_META: Record<LanguageCode, { name: string; glyph: string; locale: string }> = {
  hi: { name: 'Hindi', glyph: 'अ', locale: 'hi-IN' },
  ja: { name: 'Japanese', glyph: 'あ', locale: 'ja-JP' },
  de: { name: 'German', glyph: 'ß', locale: 'de-DE' },
}

export const isLanguage = (value: string | null): value is LanguageCode => !!value && value in LANGUAGE_META

/** Read text aloud. Returns false when this browser has no speech support. */
export function speak(text: string, code: LanguageCode, rate = 0.9): boolean {
  if (!('speechSynthesis' in window)) return false
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = LANGUAGE_META[code].locale
  utterance.rate = rate
  const voice = window.speechSynthesis.getVoices().find((item) => item.lang.replace('_', '-').startsWith(code))
  if (voice) utterance.voice = voice
  window.speechSynthesis.speak(utterance)
  return true
}
