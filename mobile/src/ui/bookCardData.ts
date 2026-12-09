import type { AudioBook } from '../types';
import type { AccessType } from './BookTags';

/**
 * Everything a book card or row needs to draw itself. The same shape feeds BookCard, BookRow and the mini player,
 * so screens map their data once (see `fromAudioBook`) instead of every card taking a different type.
 */
export interface BookCardData {
  id: string;
  title: string;
  /** Author / narrator line. */
  subtitle?: string;
  coverUrl?: string | null;
  /** Total length in seconds. */
  durationSeconds?: number;
  accessType?: AccessType;
  /** The listener bought this Prime book. */
  owned?: boolean;
  /** 0 to 1 listening progress; draws a progress bar when above 0. */
  progress?: number;
}

export function fromAudioBook(book: AudioBook, extra: Partial<BookCardData> = {}): BookCardData {
  return {
    id: book.id,
    title: book.title,
    subtitle: book.author,
    coverUrl: book.thumbnail || null,
    durationSeconds: book.duration,
    ...extra,
  };
}
