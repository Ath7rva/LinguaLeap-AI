import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import LandingPage from './LandingPage'

const show = () => render(<MemoryRouter><LandingPage /></MemoryRouter>)

describe('LandingPage', () => {
  it('offers the demo without an account, plus normal sign in', () => {
    show()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Hindi, Japanese or German')
    expect(screen.getByRole('button', { name: /try hindi without an account/i })).toBeEnabled()
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/auth?mode=login')
  })

  it('changes the demo and the example when another language is picked', () => {
    show()
    fireEvent.click(screen.getByRole('radio', { name: /german/i }))
    expect(screen.getByRole('button', { name: /try german without an account/i })).toBeInTheDocument()
    expect(screen.getByText('Ich möchte einen Kaffee.')).toBeInTheDocument()
  })
})
