import React, { useMemo, useState } from 'react';
import { Globe, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { fetchOpenNetworkTrending, searchOpenNetworkTracks } from '../services/openMusic';
import { Movie, Track } from '../types/music';
import { MoviePoster } from './MoviePoster';
import { TrackCard } from './TrackCard';
import { TrackRow } from './TrackRow';

interface SearchViewProps {
  movies: Movie[];
  tracks: Track[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  currentTrack: Track | null;
  isPlaying: boolean;
  favorites: string[];
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onArtistClick: (artistId: string) => void;
  onAttachAudio: (track: Track) => void;
  onAddExternalTracks: (newTracks: Track[]) => void;
}

const CAT_FILTERS = ['All', 'Bollywood 2022', 'Hindi', 'English', 'Punjabi', 'Haryanvi'] as const;
type CatFilter = (typeof CAT_FILTERS)[number];

export const SearchView: React.FC<SearchViewProps> = ({
  movies,
  tracks,
  searchQuery,
  onSearchChange,
  currentTrack,
  isPlaying,
  favorites,
  onPlayTrack,
  onToggleFavorite,
  onAddToPlaylist,
  onArtistClick,
  onAttachAudio,
  onAddExternalTracks,
}) => {
  const [cat, setCat] = useState<CatFilter>('All');
  const [openTracks, setOpenTracks] = useState<Track[]>([]);
  const [openLoading, setOpenLoading] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);
  const [openQuery, setOpenQuery] = useState('');

  const matchedMovies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q && cat !== 'Bollywood 2022') return [];
    return movies.filter((m) => {
      if (!q) return true;
      return `${m.title} ${m.director} ${m.composer} ${m.genreLabel}`.toLowerCase().includes(q);
    });
  }, [movies, searchQuery, cat]);

  const matchedTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      if (cat === 'Bollywood 2022' && !t.isBollywood2022) return false;
      if (cat === 'Hindi' && t.language !== 'Hindi') return false;
      if (cat === 'English' && !['English', 'Hollywood', 'International'].includes(t.language)) return false;
      if (cat === 'Punjabi' && t.language !== 'Punjabi') return false;
      if (cat === 'Haryanvi' && t.language !== 'Haryanvi') return false;
      if (!q) return true;
      return `${t.title} ${t.singers || ''} ${t.artistName} ${t.movieName || ''} ${t.composer || ''} ${t.language} ${t.genre}`
        .toLowerCase()
        .includes(q);
    });
  }, [tracks, searchQuery, cat]);

  const handleOpenSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setOpenLoading(true);
    setOpenError(null);
    try {
      const q = openQuery.trim() || searchQuery.trim();
      const res = q ? await searchOpenNetworkTracks(q) : await fetchOpenNetworkTrending();
      setOpenTracks(res);
      onAddExternalTracks(res);
    } catch {
      setOpenError('Open Network (Audius) is unreachable right now. Search our built-in catalog or attach your own audio files.');
    } finally {
      setOpenLoading(false);
    }
  };

  return (
    <div className="space-y-8 pb-8">
      <div className="space-y-4">
        <h1 className="font-display text-3xl font-bold tracking-tight text-black dark:text-white">
          Search
        </h1>

        <div className="relative max-w-2xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search movies, songs, singers, or composers..."
            aria-label="Search movies or songs"
            className="w-full rounded-xl border border-black/15 bg-white py-3.5 pl-11 pr-10 text-sm text-black placeholder:text-neutral-500 focus:border-black dark:border-white/15 dark:bg-[#111111] dark:text-white dark:focus:border-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-black dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {CAT_FILTERS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                cat === c
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'border border-black/12 bg-white text-neutral-700 hover:border-black/40 dark:border-white/12 dark:bg-[#0e0e0e] dark:text-neutral-300 dark:hover:border-white/40'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Movie Matches */}
      {matchedMovies.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-black dark:text-white">
            Movies ({matchedMovies.length})
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {matchedMovies.slice(0, 12).map((movie) => (
              <button
                key={movie.id}
                type="button"
                onClick={() => onSearchChange(movie.title)}
                className="group overflow-hidden rounded-xl border border-black/10 bg-white text-left dark:border-white/10 dark:bg-[#0e0e0e]"
              >
                <div className="aspect-[3/4] overflow-hidden">
                  <MoviePoster movie={movie} className="h-full w-full" />
                </div>
                <div className="p-2.5">
                  <div className="truncate text-xs font-semibold text-black dark:text-white">
                    {movie.title}
                  </div>
                  <div className="text-[10px] text-neutral-500">{movie.year}</div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Track Results */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-black dark:text-white">
            Songs
          </h2>
          <span className="font-mono text-xs tabular-nums text-neutral-500">
            {matchedTracks.length} results
          </span>
        </div>

        {matchedTracks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-black/15 py-12 text-center dark:border-white/15">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              No matching songs found for “{searchQuery}”.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.06] rounded-xl border border-black/10 bg-white p-2 dark:divide-white/[0.06] dark:border-white/10 dark:bg-[#0d0d0d]">
            {matchedTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                index={idx}
                track={track}
                isActive={currentTrack?.id === track.id}
                isPlaying={isPlaying}
                isFavorite={favorites.includes(track.id)}
                onPlay={(t) => onPlayTrack(t, matchedTracks)}
                onToggleFavorite={onToggleFavorite}
                onAddToPlaylist={onAddToPlaylist}
                onArtistClick={onArtistClick}
                onAttachAudio={onAttachAudio}
              />
            ))}
          </div>
        )}
      </section>

      {/* Open Network Royalty-Free Streaming Search */}
      <section className="rounded-xl border border-black/10 bg-white p-5 sm:p-6 dark:border-white/10 dark:bg-[#0e0e0e]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-black/5 text-black dark:bg-white/10 dark:text-white">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-black dark:text-white">
                Open Network Full-Length Tracks
              </h2>
              <p className="text-xs text-neutral-500">
                Search licensed independent songs streaming full-length from Audius (no API key needed).
              </p>
            </div>
          </div>

          <form onSubmit={handleOpenSearch} className="flex items-center gap-2">
            <input
              type="text"
              value={openQuery}
              onChange={(e) => setOpenQuery(e.target.value)}
              placeholder="Search Audius..."
              className="rounded-lg border border-black/15 bg-neutral-50 px-3 py-2 text-xs text-black placeholder:text-neutral-400 dark:border-white/15 dark:bg-[#161616] dark:text-white"
            />
            <button
              type="submit"
              disabled={openLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-black disabled:opacity-50 whitespace-nowrap"
            >
              {openLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              <span>Search</span>
            </button>
          </form>
        </div>

        {openError && (
          <p className="mt-4 rounded-lg border border-black/10 bg-neutral-100 px-4 py-3 text-xs text-neutral-700 dark:border-white/10 dark:bg-[#181818] dark:text-neutral-300">
            {openError}
          </p>
        )}

        {openTracks.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {openTracks.map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                isActive={currentTrack?.id === track.id}
                isPlaying={isPlaying}
                isFavorite={favorites.includes(track.id)}
                onPlay={(t) => onPlayTrack(t, openTracks)}
                onToggleFavorite={onToggleFavorite}
                onAddToPlaylist={onAddToPlaylist}
                onArtistClick={onArtistClick}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
