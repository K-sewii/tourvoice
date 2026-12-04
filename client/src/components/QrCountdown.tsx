import { useTranslation } from 'react-i18next'

export function QrCountdown({ seconds }: { seconds: number }) {
  const { t } = useTranslation()
  const mm = Math.floor(seconds / 60)
  const ss = String(seconds % 60).padStart(2, '0')
  // Screen readers only hear the 30 s and 10 s marks, not every tick.
  const announce = seconds <= 10 ? 10 : seconds <= 30 ? 30 : null
  return (
    <>
      <div className={`qr-countdown${seconds < 10 ? ' warn' : ''}`}>
        <span aria-hidden="true">⏱</span> {t('qr.remaining')}: {mm}:{ss}
      </div>
      <span className="sr-only" aria-live="polite">
        {announce !== null ? `${t('qr.remaining')}: ${announce}s` : ''}
      </span>
    </>
  )
}
