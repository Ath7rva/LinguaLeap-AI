import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useAuthStore } from '../store/auth'
import { LanguageCode } from '../types'
import { errorMessage, startGuest } from './api'

/** One click into a private demo workspace, no form. */
export function useGuest() {
  const navigate = useNavigate()
  const signIn = useAuthStore((state) => state.signIn)
  const [starting, setStarting] = useState<LanguageCode | null>(null)
  const [error, setError] = useState('')

  const start = async (code: LanguageCode) => {
    setStarting(code)
    setError('')
    try {
      const data = await startGuest(code)
      signIn(data.user, data.access_token, data.refresh_token)
      navigate('/app/today')
    } catch (err) {
      setError(errorMessage(err))
      setStarting(null)
    }
  }
  return { start, starting, error }
}
