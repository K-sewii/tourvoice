import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { markQrEntry } from '../../lib/deviceId'
import { isQrExpired, markQrExpired, qrRemainingMs } from '../../lib/qrSession'

describe('qrSession', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('gives 60 s right after a QR scan', () => {
    markQrEntry()
    expect(qrRemainingMs()).toBe(60_000)
    expect(isQrExpired()).toBe(false)
  })

  it('is alive at 59 s and expired at 60 s', () => {
    markQrEntry()
    vi.advanceTimersByTime(59_000)
    expect(isQrExpired()).toBe(false)
    expect(qrRemainingMs()).toBe(1000)
    vi.advanceTimersByTime(1000)
    expect(qrRemainingMs()).toBe(0)
    expect(isQrExpired()).toBe(true)
  })

  it('resets when the QR is scanned again after expiry', () => {
    markQrEntry()
    markQrExpired()
    expect(isQrExpired()).toBe(true)
    vi.advanceTimersByTime(5000)
    markQrEntry()
    expect(isQrExpired()).toBe(false)
    expect(qrRemainingMs()).toBe(60_000)
  })

  it('ignores normal web visits', () => {
    expect(qrRemainingMs()).toBeNull()
    expect(isQrExpired()).toBe(false)
  })
})
