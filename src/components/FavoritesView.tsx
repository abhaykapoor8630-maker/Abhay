import React, { useMemo, useState } from 'react';
import { Film, Heart, Play, Shuffle } from 'lucide-react';
import { Track } from '../types/music';
import { formatTime } from '../utils/storage';
import { TrackRow } from './TrackRow';

interface FavoritesViewProps {
  tracks: Track[];
  favorites: string[];
  likedCount: number;
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onShuffleTracks: (queue: Track[]) => void;
  onOpenReelsWithTracks: (queue: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onArtistClick: (artistId: string) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  tracks,
  favorites,
  likedCount,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onShuffleTracks,
  onOpenReelsWithTracks,
  onToggleFavorite,
  onAddToPlaylist,
  onArtistClick,
}) => {
  const [filterText, setFilterText] = useState('');

  const favTracks = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return tracks.filter((t) => {
      if (!favorites.includes(t.id)) return false;
      if (!q) return true;
      return `${t.title} ${t.artistName} ${t.language} ${t.genre}`.toLowerCase().includes(q);
    });
  }, [tracks, favorites, filterText]);

  const totalSec = useMemo(() => favTracks.reduce((sum, t) => sum + t.durationSec, 0), [favTracks]);

  return (
    <div className="space-y-7 pb-8">
      <section className="rounded-3xl bg-gradient-to-br from-violet-700 via-fuchsia-700 to-[#110c1f] p-6 sm:p-8 lg:p-10 text-white">
        <div className="flex items-center gap-2 text-xs font-medium text-white/85">
          <Heart className="h-4 w-4 fill-current" />
          <span>Saved Collection</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{favTracks.length} songs</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{formatTime(totalSec)}</span>
        </div>

        <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
          Favorite Songs
        </h1>
        <p className="mt-2 text-sm text-white/85">
          Every track you heart across Home, Explore, and Music Reels lives here ({likedCount} total likes given).
        </p>

        {favTracks.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onPlayTrack(favTracks[0], favTracks)}
              className="flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-zinc-950 hover:bg-zinc-100 transition-colors"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Play All</span>
            </button>
            <button
              type="button"
              onClick={() => onShuffleTracks(favTracks)}
              className="flex h-11 items-center gap-2 rounded-full bg-black/30 px-5 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-black/45 transition-colors"
            >
              <Shuffle className="h-4 w-4" />
              <span>Shuffle</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenReelsWithTracks(favTracks)}
              className="flex h-11 items-center gap-2 rounded-full bg-black/30 px-5 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-black/45 transition-colors"
            >
              <Film className="h-4 w-4" />
              <span>Play in Reels</span>
            </button>
          </div>
        )}
      </section>

      {favorites.length > 0 && (
        <input
          type="text"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter your favorites by song, artist, or genre..."
          className="w-full max-w-md rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 dark:border-white/10 dark:bg-[#101019] dark:text-white"
        />
      )}

      {favTracks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 py-14 text-center dark:border-white/15">
          <Heart className="mx-auto h-9 w-9 text-zinc-400" />
          <p className="mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {favorites.length === 0 ? 'No favorites saved yet.' : 'No favorites match your filter.'}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Tap the heart icon on any song or double-tap inside Music Reels to save it here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.05] rounded-2xl border border-black/[0.06] bg-white p-2 dark:divide-white/[0.05] dark:border-white/[0.06] dark:bg-[#0e0e16]">
          {favTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              index={idx}
              track={track}
              isActive={currentTrack?.id === track.id}
              isPlaying={isPlaying}
              isFavorite={true}
              onPlay={(t) => onPlayTrack(t, favTracks)}
              onToggleFavorite={onToggleFavorite}
              onAddToPlaylist={onAddToPlaylist}
              onArtistClick={onArtistClick}
            />
          ))}
        </div>
      )}
    </div>
  );
};
