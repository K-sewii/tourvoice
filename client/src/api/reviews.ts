import { request } from './http'
import type { PlaceReviews, Review } from './types'

export const getReviews = (slug: string, signal?: AbortSignal) =>
  request<PlaceReviews>('GET', `/places/${encodeURIComponent(slug)}/reviews`, undefined, signal)

export const saveReview = (placeId: number, rating: number, comment: string) =>
  request<Review>('PUT', `/me/reviews/${placeId}`, { rating, comment })

export const deleteReview = (placeId: number) => request<void>('DELETE', `/me/reviews/${placeId}`)
