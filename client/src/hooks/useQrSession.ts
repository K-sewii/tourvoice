import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { markQrExpired, qrRemainingMs } from '../lib/qrSession'

/** Seconds left of the QR session (null when not a QR visit). Redirects to the expired page at 0. */
export function useQrSession(lang: string): number | null {
  const navigate = useNavigate()
  const [remainingMs, setRemainingMs] = useState<number | null>(() => qrRemainingMs())
  const active = remainingMs !== null

  useEffect(() => {
    if (!active) return
    const id = setInterval(() => {
      const ms = qrRemainingMs()
      setRemainingMs(ms)
      if (ms === 0) {
        clearInterval(id)
        markQrExpired()
        navigate(`/${lang}/qr-expired`, { replace: true })
      }
    }, 1000)
    return () => clearInterval(id)
  }, [active, lang, navigate])

  return remainingMs === null ? null : Math.ceil(remainingMs / 1000)
}
