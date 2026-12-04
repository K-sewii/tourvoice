import { useTranslation } from 'react-i18next'

export default function QrExpiredPage() {
  const { t } = useTranslation()
  return (
    <div className="container">
      <div className="qr-expired">
        <h1 className="page-title">{t('qr.expired_title')}</h1>
        <p>{t('qr.expired_text')}</p>
      </div>
    </div>
  )
}
