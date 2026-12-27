import { Genre, Language, Track } from '../types/music';
import { MIN_FULL_LENGTH_SEC } from './fullLengthAudio';

interface AudiusTrack {
  id: string;
  title: string;
  duration: number;
  play_count?: number;
  favorite_count?: number;
  genre?: string;
  mood?: string;
  license?: string | null;
  is_stream_gated?: boolean;
  is_unlisted?: boolean;
  preview_cid?: string | null;
  release_date?: string | null;
  artwork?: {
    '150x150'?: string;
    '480x480'?: string;
    '1000x1000'?: string;
  };
  user?: {
    name?: string;
    handle?: string;
    is_verified?: boolean;
  };
}

const AUDIUS_API_BASE = 'https://api.audius.co/v1';
const APP_NAME = 'SonoraMusicApp';

function mapGenre(raw?: string): Genre {
  if (!raw) return 'Trending';
  const s = raw.toLowerCase();
  if (s.includes('hip') || s.includes('rap')) return 'Hip-Hop';
  if (s.includes('pop')) return 'Pop';
  if (s.includes('rock') || s.includes('metal') || s.includes('punk')) return 'Rock';
  if (s.includes('electronic') || s.includes('edm') || s.includes('house') || s.includes('techno')) return 'EDM';
  if (s.includes('lo-fi') || s.includes('ambient') || s.includes('chill')) return 'Lo-Fi';
  if (s.includes('classical') || s.includes('acoustic')) return 'Classical';
  return 'Trending';
}

function mapLanguage(raw?: string, title?: string): Language {
  const combined = `${raw || ''} ${title || ''}`.toLowerCase();
  if (combined.includes('hindi') || combined.includes('bollywood')) return 'Hindi';
  if (combined.includes('punjabi')) return 'Punjabi';
  if (combined.includes('haryanvi')) return 'Haryanvi';
  return 'International';
}

function isEligibleFullLength(item: AudiusTrack): boolean {
  if (!item?.id || !item?.title) return false;
  if (item.is_stream_gated) return false;
  if (item.is_unlisted) return false;
  // Strictly enforce full-length tracks only — reject clips shorter than 60 seconds
  if (typeof item.duration !== 'number' || item.duration < Math.max(60, MIN_FULL_LENGTH_SEC)) {
    return false;
  }
  // Keep single songs / sessions reasonable (exclude massive multi-hour DJ mixes if desired, keep up to 20 min)
  if (item.duration > 1200) return false;
  return true;
}

function toSonoraTrack(item: AudiusTrack): Track {
  const yearMatch = item.release_date?.slice(0, 4);
  const year = yearMatch && /^\d{4}$/.test(yearMatch) ? Number(yearMatch) : 2026;
  const licenseTag = item.license && item.license.trim() && item.license !== 'All rights reserved'
    ? `Full-Length · ${item.license}`
    : item.user?.is_verified
      ? 'Full-Length · Verified Audius'
      : 'Full-Length · Audius Open Network';

  return {
    id: `audius-${item.id}`,
    title: item.title.trim(),
    artistId: `audius-artist-${item.user?.handle || 'indie'}`,
    artistName: item.user?.name || item.user?.handle || 'Independent Artist',
    album: 'Audius Open Network',
    year,
    durationSec: Math.round(item.duration),
    language: mapLanguage(item.genre, item.title),
    genre: mapGenre(item.genre),
    plays: item.play_count || 0,
    likes: item.favorite_count || 0,
    isTrending: true,
    coverImage: item.artwork?.['480x480'] || item.artwork?.['1000x1000'] || undefined,
    coverPalette: ['#171717', '#404040', '#d4d4d4'],
    coverMotif: 'waves',
    audioType: 'stream',
    audioStatus: 'ready',
    streamUrl: `${AUDIUS_API_BASE}/tracks/${item.id}/stream?app_name=${APP_NAME}`,
    licenseLabel: licenseTag,
    moodLine: item.genre
      ? `${item.genre} · Full-length licensed stream via Audius Open Network`
      : 'Full-length stream via Audius Open Network',
    externalAttribution: 'Audius Open Network',
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 7000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

export async function fetchOpenNetworkTrending(limit = 12): Promise<Track[]> {
  const res = await fetchWithTimeout(`${AUDIUS_API_BASE}/tracks/trending?app_name=${APP_NAME}&limit=25`);
  if (!res.ok) throw new Error('Open Network is temporarily unavailable.');
  const json = await res.json();
  const list: AudiusTrack[] = Array.isArray(json?.data) ? json.data : [];
  return list.filter(isEligibleFullLength).slice(0, limit).map(toSonoraTrack);
}

export async function searchOpenNetworkTracks(query: string, limit = 12): Promise<Track[]> {
  if (!query.trim()) return fetchOpenNetworkTrending(limit);
  const encoded = encodeURIComponent(query.trim());
  const res = await fetchWithTimeout(
    `${AUDIUS_API_BASE}/tracks/search?query=${encoded}&app_name=${APP_NAME}&limit=25`,
  );
  if (!res.ok) throw new Error('Search could not reach Open Network.');
  const json = await res.json();
  const list: AudiusTrack[] = Array.isArray(json?.data) ? json.data : [];
  return list.filter(isEligibleFullLength).slice(0, limit).map(toSonoraTrack);
}
