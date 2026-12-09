import { apiClient } from './apiClient';

export const SUPPORT_CATEGORIES = [
  { key: 'general', label: 'General' },
  { key: 'payment', label: 'Payment' },
  { key: 'playback', label: 'Playback' },
  { key: 'account', label: 'Account' },
  { key: 'other', label: 'Other' },
] as const;

export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number]['key'];

/** open = waiting for us, answered = we replied, closed = finished. */
export type TicketStatus = 'open' | 'answered' | 'closed';

export interface Ticket {
  id: string;
  subject: string;
  category: string;
  status: TicketStatus;
  created_at: string;
  last_message_at: string;
}

export interface TicketMessage {
  id: string;
  sender: 'user' | 'admin';
  body: string;
  image?: string | null;
  created_at: string;
}

export interface TicketDetail extends Ticket {
  messages: TicketMessage[];
}

export const SUBJECT_MAX = 150;
export const BODY_MAX = 2000;

export const getTickets = () => apiClient.get<Ticket[]>('/v1/support/tickets');
export const getTicket = (id: string) => apiClient.get<TicketDetail>(`/v1/support/tickets/${id}`);
export const createTicket = (subject: string, category: SupportCategory, message: string) =>
  apiClient.post<TicketDetail>('/v1/support/tickets', { subject, category, message });
export const replyToTicket = (id: string, message: string) =>
  apiClient.post<TicketDetail>(`/v1/support/tickets/${id}/messages`, { message });
export const closeTicket = (id: string) => apiClient.post<Ticket>(`/v1/support/tickets/${id}/close`, {});
