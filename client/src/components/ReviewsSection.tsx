import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/http'
import { deleteReview, getReviews, saveReview } from '../api/reviews'
import type { PlaceDetail, Review } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { useLang, useLocalePath } from '../hooks/useLang'
import { formatVnDate } from '../lib/time'
import { ErrorState } from './States'

const COMMENT_MAX = 500
const STARS = [1, 2, 3, 4, 5]

function Stars({ value }: { value: number }) {
  return (
    <span className="stars" aria-hidden="true">
      {STARS.map((n) => (
        <span key={n} className={n <= Math.round(value) ? 'on' : undefined}>
          ★
        </span>
      ))}
    </span>
  )
}

/** Food spot reviews: summary, the signed-in customer's own review form, then the latest reviews. */
export function ReviewsSection({ place }: { place: PlaceDetail }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { user } = useAuth()
  const reviews = useAsync(`reviews:${place.slug}:${user?.email ?? ''}`, (s) => getReviews(place.slug, s))
  const data = reviews.data

  return (
    <section className="section" aria-labelledby="reviews">
      <h2 id="reviews" className="section-head" style={{ fontSize: '1.3rem' }}>
        {t('reviews.title')}
      </h2>

      {reviews.error ? (
        <ErrorState error={reviews.error} onRetry={reviews.reload} />
      ) : !data ? (
        <p className="card-meta">{t('common.loading')}</p>
      ) : (
        <>
          {data.count > 0 && (
            <p className="review-summary">
              <strong>{data.average.toFixed(1)}</strong>
              <Stars value={data.average} />
              <span className="card-meta">{t('reviews.count', { count: data.count })}</span>
            </p>
          )}

          {user ? (
            <ReviewForm
              key={data.mine ? `${data.mine.id}:${data.mine.updatedAt}` : 'new'}
              placeId={place.id}
              mine={data.mine}
              onSaved={reviews.reload}
            />
          ) : (
            <LoginToReview />
          )}

          {data.items.length === 0 ? (
            <p className="card-meta">{t('reviews.empty')}</p>
          ) : (
            <ul className="review-list">
              {data.items.map((r) => (
                <li key={r.id} className="review-item">
                  <div className="review-head">
                    <strong>{r.authorName}</strong>
                    <Stars value={r.rating} />
                    <span className="visually-hidden">{t('reviews.starLabel', { n: r.rating })}</span>
                    <time className="card-meta" dateTime={r.updatedAt}>
                      {formatVnDate(r.updatedAt, lang)}
                    </time>
                  </div>
                  {r.comment && <p className="review-comment">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}

function LoginToReview() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const to = useLocalePath()
  return (
    <button
      type="button"
      className="btn btn-outline"
      onClick={() => navigate(to(`/auth?returnUrl=${encodeURIComponent(location.pathname + location.search)}`))}
    >
      {t('reviews.loginToReview')}
    </button>
  )
}

function ReviewForm({ placeId, mine, onSaved }: { placeId: number; mine: Review | null; onSaved: () => void }) {
  const { t } = useTranslation()
  const [rating, setRating] = useState(mine?.rating ?? 0)
  const [comment, setComment] = useState(mine?.comment ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
      onSaved()
    } catch (err) {
      // 401 already signs the user out (AuthProvider); the section then shows the login button.
      if (!(err instanceof ApiError && err.status === 401)) setError(t('reviews.error'))
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (rating < 1) return setError(t('reviews.pickRating'))
    void run(() => saveReview(placeId, rating, comment))
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <fieldset>
        <legend>{mine ? t('reviews.yourReview') : t('reviews.rateThis')}</legend>
        <div className="star-picker" role="radiogroup" aria-label={t('reviews.rateThis')}>
          {STARS.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={t('reviews.starLabel', { n })}
              className={n <= rating ? 'on' : undefined}
              onClick={() => setRating(n)}
              disabled={busy}
            >
              ★
            </button>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor="review-comment">{t('reviews.commentLabel')}</label>
        <textarea
          id="review-comment"
          rows={3}
          maxLength={COMMENT_MAX}
          value={comment}
          placeholder={t('reviews.commentPlaceholder')}
          onChange={(e) => setComment(e.target.value)}
          disabled={busy}
        />
      </div>

      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}

      <div className="secondary-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {mine ? t('reviews.update') : t('reviews.submit')}
        </button>
        {mine && (
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => run(() => deleteReview(placeId))}>
            {t('reviews.delete')}
          </button>
        )}
      </div>
    </form>
  )
}
