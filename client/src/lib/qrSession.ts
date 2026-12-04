/** A visit that starts from a QR scan is only usable for 60 seconds (client-side check only). */
export const QR_TTL_MS = 60_000

// Same key deviceId.ts writes in markQrEntry(). Duplicated on purpose: deviceId.ts imports this
// module, so importing entrySource() back would create a cycle.
const ENTRY_KEY = 'tv.entry'
const START_KEY = 'tv.qr.start'
const EXPIRED_KEY = 'tv.qr.expired'

/** Begin (or restart) the 60 s window; every QR scan resets the counter and the expired flag. */
export function startQrSession(now = Date.now()): void {
  try {
    sessionStorage.setItem(START_KEY, String(now))
    sessionStorage.removeItem(EXPIRED_KEY)
  } catch {
    // storage blocked — treated as "no QR session"
  }
}

/** Milliseconds left, or null when this tab has no QR session. */
export function qrRemainingMs(now = Date.now()): number | null {
  try {
    if (sessionStorage.getItem(ENTRY_KEY) !== 'qr') return null
    const raw = sessionStorage.getItem(START_KEY)
    if (raw === null) return null
    const start = Number(raw)
    if (!Number.isFinite(start)) return null
    return Math.max(0, start + QR_TTL_MS - now)
  } catch {
    return null
  }
}

export function isQrExpired(now = Date.now()): boolean {
  try {
    if (sessionStorage.getItem(EXPIRED_KEY) === '1') return true
  } catch {
    return false
  }
  return qrRemainingMs(now) === 0
}

export function markQrExpired(): void {
  try {
    sessionStorage.setItem(EXPIRED_KEY, '1')
  } catch {
    // ignore
  }
}
