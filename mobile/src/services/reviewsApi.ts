import { apiClient } from './apiClient';

export interface Review {
  id: string;
  rating: number;
  text?: string | null;
  /** First name only (reviews are public). */
  reviewer: string;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
}

export interface ReviewsResponse {
  average: number | null;
  count: number;
  /** "1".."5" to how many listeners gave that rating. */
  distribution: Record<string, number>;
  /** The listener has played enough of the book to rate it. */
  can_review: boolean;
  my_review: Review | null;
  items: Review[];
  page: number;
  per_page: number;
  total_with_text: number;
}

export const getReviews = (bookId: string, page = 1, perPage = 20) =>
  apiClient.get<ReviewsResponse>(`/v1/books/${bookId}/reviews?page=${page}&per_page=${perPage}`);

export const saveReview = (bookId: string, rating: number, text: string) =>
  apiClient.put<Review>(`/v1/books/${bookId}/review`, { rating, text: text.trim() || null });

export const deleteReview = (bookId: string) => apiClient.delete<void>(`/v1/books/${bookId}/review`);
