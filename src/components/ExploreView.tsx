import React, { useMemo, useState } from 'react';
import { Globe, Loader2, RefreshCw, Search, Sparkles } from 'lucide-react';
import { ALL_GENRES, ALL_LANGUAGES } from '../data/catalog';
import { fetchOpenNetworkTrending, searchOpenNetworkTracks } from '../services/openMusic';
import { Genre, HistoryEntry, Language, Track } from '../types/music';
import { TrackCard } from './TrackCard';

interface ExploreViewProps {
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  favorites: string[];
  liked: string[];
  history: HistoryEntry[];
  initialLanguage?: Language | 'All';
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onArtistClick: (artistId: string) => void;
  onAddExternalTracks: (newTracks: Track[]) => void;
}

type SortKey = 'trending' | 'newest' | 'duration' | 'title';

export const ExploreView: React.FC<ExploreViewProps> = ({
  tracks,
  currentTrack,
  isPlaying,
  favorites,
  liked,
  history,
  initialLanguage = 'All',
  searchQuery,
  onSearchChange,
  onPlayTrack,
  onToggleFavorite,
  onAddToPlaylist,
  onArtistClick,
  onAddExternalTracks,
}) => {
  const [selectedLang, setSelectedLang] = useState<'All' | Language>(initialLanguage);
  const [selectedGenre, setSelectedGenre] = useState<'All' | Genre>('All');
  const [sortBy, setSortBy] = useState<SortKey>('trending');

  // Open Network (Audius) state
  const [openTracks, setOpenTracks] = useState<Track[]>([]);
  const [openLoading, setOpenLoading] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);
  const [openLoaded, setOpenLoaded] = useState(false);
  const [openQuery, setOpenQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tracks.filter((t) => {
      if (selectedLang !== 'All' && t.language !== selectedLang) return false;
      if (
        selectedGenre !== 'All' &&
        t.genre !== selectedGenre &&
        !t.secondaryGenres?.includes(selectedGenre)
      ) {
        return false;
      }
      if (q) {
        const hay = `${t.title} ${t.artistName} ${t.album} ${t.language} ${t.genre}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'trending') return b.plays - a.plays;
      if (sortBy === 'newest') return b.year - a.year || b.plays - a.plays;
      if (sortBy === 'duration') return b.durationSec - a.durationSec;
      return a.title.localeCompare(b.title);
    });
  }, [tracks, selectedLang, selectedGenre, searchQuery, sortBy]);

  // Smart recommendations computed from user's likes, favorites, and listening history
  const recommended = useMemo(() => {
    const langScores = new Map<Language, number>();
    const genreScores = new Map<Genre, number>();
    const engaged = new Set<string>([...favorites, ...liked]);

    const addWeight = (trackId: string, w: number) => {
      const tr = tracks.find((t) => t.id === trackId);
      if (!tr) return;
      langScores.set(tr.language, (langScores.get(tr.language) || 0) + w);
      genreScores.set(tr.genre, (genreScores.get(tr.genre) || 0) + w);
    };

    favorites.forEach((id) => addWeight(id, 3));
    liked.forEach((id) => addWeight(id, 2));
    history.slice(0, 8).forEach((h) => addWeight(h.trackId, 1));

    const scored = tracks
      .filter((t) => !engaged.has(t.id))
      .map((t) => ({
        track: t,
        score: (langScores.get(t.language) || 0) * 1.4 + (genreScores.get(t.genre) || 0) * 1.2 + t.plays / 50_000_000,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((item) => item.track);

    return scored.length > 0 ? scored : tracks.slice(0, 5);
  }, [tracks, favorites, liked, history]);

  const loadOpenNetwork = async (queryText?: string) => {
    setOpenLoading(true);
    setOpenError(null);
    try {
      const res = queryText?.trim()
        ? await searchOpenNetworkTracks(queryText)
        : await fetchOpenNetworkTrending();
      setOpenTracks(res);
      setOpenLoaded(true);
      onAddExternalTracks(res);
    } catch {
      setOpenError('Could not connect to the Audius Open Network right now. Enjoy our full-length studio catalog above or import your own audio files in Profile.');
    } finally {
      setOpenLoading(false);
    }
  };

  return (
    <div className="space-y-9 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Explore
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Browse 7 languages, 12 genres, smart recommendations, and live open streams.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-select" className="text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
            Sort by
          </label>
          <select
            id="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-medium text-zinc-900 dark:border-white/10 dark:bg-[#101019] dark:text-white"
          >
            <option value="trending">Most Played</option>
            <option value="newest">Newest</option>
            <option value="duration">Longest</option>
            <option value="title">A – Z</option>
          </select>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-4 rounded-2xl border border-black/[0.06] bg-white p-4 sm:p-5 dark:border-white/[0.06] dark:bg-[#0e0e16]">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Languages</div>
          <div className="flex flex-wrap gap-1.5">
            {(['All', ...ALL_LANGUAGES] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setSelectedLang(lang)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedLang === lang
                    ? 'bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/[0.12]'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.06]">
          <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Genres</div>
          <div className="flex flex-wrap gap-1.5">
            {(['All', ...ALL_GENRES] as const).map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedGenre === genre
                    ? 'bg-violet-600 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/[0.12]'
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filtered Catalog Results */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-white">
            Catalog Results
          </h2>
          <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            {filtered.length} full-length songs
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/15 py-12 text-center dark:border-white/15">
            <Search className="h-8 w-8 text-zinc-400" />
            <p className="mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
              No songs match your current filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedLang('All');
                setSelectedGenre('All');
                onSearchChange('');
              }}
              className="mt-4 rounded-xl bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filtered.map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                isActive={currentTrack?.id === track.id}
                isPlaying={isPlaying}
                isFavorite={favorites.includes(track.id)}
                onPlay={(t) => onPlayTrack(t, filtered)}
                onToggleFavorite={onToggleFavorite}
                onAddToPlaylist={onAddToPlaylist}
                onArtistClick={onArtistClick}
              />
            ))}
          </div>
        )}
      </section>

      {/* Personalized Recommendations */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-violet-500" />
          <div>
            <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-white">
              Recommended For You
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tailored dynamically from your liked songs, favorites, and listening history
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {recommended.map((track) => (
            <TrackCard
              key={track.id}
              track={track}
              isActive={currentTrack?.id === track.id}
              isPlaying={isPlaying}
              isFavorite={favorites.includes(track.id)}
              onPlay={(t) => onPlayTrack(t, recommended)}
              onToggleFavorite={onToggleFavorite}
              onAddToPlaylist={onAddToPlaylist}
              onArtistClick={onArtistClick}
            />
          ))}
        </div>
      </section>

      {/* Optional Open Network Licensed Streams (Audius) */}
      <section className="rounded-2xl border border-black/[0.06] bg-white p-5 sm:p-6 dark:border-white/[0.06] dark:bg-[#0e0e16]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600/20 to-fuchsia-500/20 text-violet-500">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-zinc-900 dark:text-white">
                Open Network Live Streams
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Stream full-length independent royalty-free releases directly from Audius (no account or API key required).
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadOpenNetwork(openQuery);
            }}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <input
              type="text"
              value={openQuery}
              onChange={(e) => setOpenQuery(e.target.value)}
              placeholder="Search open network..."
              className="flex-1 sm:w-52 rounded-xl border border-black/10 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 dark:border-white/10 dark:bg-[#090910] dark:text-white"
            />
            <button
              type="submit"
              disabled={openLoading}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {openLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{openLoaded ? 'Refresh' : 'Load Streams'}</span>
            </button>
          </form>
        </div>

        {openError && (
          <p className="mt-4 rounded-xl bg-amber-500/10 px-4 py-3 text-xs text-amber-700 dark:text-amber-300">
            {openError}
          </p>
        )}

        {openTracks.length > 0 && (
          <div className="mt-5 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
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
