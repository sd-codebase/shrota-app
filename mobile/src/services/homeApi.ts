import { apiClient } from './apiClient';
import { getThumbnailUrl } from '../config/index';
import type { AudioBook } from '../types';
import type { AccessType, BookCardData } from '../ui';

/** A book as /v1/home reports it: light, with no chapters (the book page loads those). */
interface HomeBookDTO {
  id: string;
  title: string;
  thumbnail: string | null;
  total_duration: number | null;
  author_names: string[];
  genre_names: string[];
  language_name: string | null;
  access_type: AccessType;
  prime_price: number | null;
}

interface HomeResponseDTO {
  payments_enabled: boolean;
  has_preferences: boolean;
  continue_listening: {
    book: HomeBookDTO;
    current_chapter_index: number;
    current_position: number;
    progress_percentage: number;
    last_played_at: string | null;
  }[];
  featured: HomeBookDTO[];
  new_releases: HomeBookDTO[];
  genre_sections: {
    genre: { id: string; name: string; short_name: string; thumbnail: string | null };
    books: HomeBookDTO[];
  }[];
}

/** A home row item: what the card draws plus the book to open when it is tapped. */
export interface HomeBook {
  card: BookCardData;
  book: AudioBook;
}

export interface HomeData {
  paymentsEnabled: boolean;
  hasPreferences: boolean;
  continueListening: HomeBook[];
  featured: HomeBook[];
  newReleases: HomeBook[];
  genreSections: { id: string; title: string; books: HomeBook[] }[];
}

function toHomeBook(dto: HomeBookDTO, progress?: number): HomeBook {
  const cover = dto.thumbnail ? getThumbnailUrl(dto.thumbnail) : '';
  const author = dto.author_names.join(', ');
  return {
    card: {
      id: dto.id,
      title: dto.title,
      subtitle: author || undefined,
      coverUrl: cover || null,
      durationSeconds: dto.total_duration ?? undefined,
      accessType: dto.access_type,
      progress,
    },
    book: {
      id: dto.id,
      title: dto.title,
      author: author || 'Unknown Author',
      thumbnail: cover,
      chapters: [],
      duration: dto.total_duration ?? 0,
      description: '',
      genreNames: dto.genre_names,
      languageName: dto.language_name ?? undefined,
    },
  };
}

/** Everything the Home screen needs in one request. */
export async function fetchHome(): Promise<HomeData> {
  const r = await apiClient.get<HomeResponseDTO>('/v1/home');
  return {
    paymentsEnabled: r.payments_enabled,
    hasPreferences: r.has_preferences,
    continueListening: r.continue_listening.map((c) => toHomeBook(c.book, c.progress_percentage / 100)),
    featured: r.featured.map((b) => toHomeBook(b)),
    newReleases: r.new_releases.map((b) => toHomeBook(b)),
    genreSections: r.genre_sections
      .filter((s) => s.books.length > 0)
      .map((s) => ({ id: s.genre.id, title: s.genre.short_name || s.genre.name, books: s.books.map((b) => toHomeBook(b)) })),
  };
}
