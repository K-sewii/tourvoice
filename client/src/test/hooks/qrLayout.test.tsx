import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LangLayout } from '../../App'
import { AuthProvider } from '../../auth/AuthContext'
import '../../i18n'
import { markQrEntry } from '../../lib/deviceId'

vi.mock('../../hooks/usePresence', () => ({ usePresence: () => {} }))

function renderAt(path: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/:lang" element={<LangLayout />}>
            <Route index element={<div>home-content</div>} />
            <Route path="qr-expired" element={<div>expired-content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('LangLayout QR session', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('redirects to the expired page after 60 s of a QR visit', () => {
    markQrEntry()
    renderAt('/vi')
    expect(screen.getByText('home-content')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(61_000)
    })
    expect(screen.getByText('expired-content')).toBeInTheDocument()
    expect(screen.queryByText('home-content')).not.toBeInTheDocument()
  })

  it('does not redirect a normal web visit', () => {
    renderAt('/vi')
    act(() => {
      vi.advanceTimersByTime(61_000)
    })
    expect(screen.getByText('home-content')).toBeInTheDocument()
  })
})
