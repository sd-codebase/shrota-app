import { apiClient } from './apiClient';

export interface InboxItem {
  id: string;
  title: string;
  body: string;
  image_url?: string | null;
  book_id?: string | null;
  created_at: string;
  is_read: boolean;
  /** Sent to this listener only (not a broadcast). */
  personal: boolean;
}

export interface InboxResponse {
  items: InboxItem[];
  unread_count: number;
  total: number;
  page: number;
  per_page: number;
}

export const getInbox = (page = 1, perPage = 20) =>
  apiClient.get<InboxResponse>(`/v1/inbox?page=${page}&per_page=${perPage}`);

export const getUnreadCount = () => apiClient.get<{ unread_count: number }>('/v1/inbox/unread-count');

export const markRead = (id: string) => apiClient.post<{ marked: number }>(`/v1/inbox/${id}/read`, {});

export const markAllRead = () => apiClient.post<{ marked: number }>('/v1/inbox/read-all', {});
