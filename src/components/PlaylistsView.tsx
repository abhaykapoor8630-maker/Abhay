import React, { useMemo, useState } from 'react';
import { ArrowLeft, Film, ListMusic, Play, Plus, Shuffle, Trash2 } from 'lucide-react';
import { Playlist, Track } from '../types/music';
import { formatTime } from '../utils/storage';
import { TrackRow } from './TrackRow';

interface PlaylistsViewProps {
  playlists: Playlist[];
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  favorites: string[];
  onCreatePlaylist: (name: string, description: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onShuffleTracks: (queue: Track[]) => void;
  onOpenReelsWithTracks: (queue: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onArtistClick: (artistId: string) => void;
}

export const PlaylistsView: React.FC<PlaylistsViewProps> = ({
  playlists,
  tracks,
  currentTrack,
  isPlaying,
  favorites,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveTrackFromPlaylist,
  onPlayTrack,
  onShuffleTracks,
  onOpenReelsWithTracks,
  onToggleFavorite,
  onAddToPlaylist,
  onArtistClick,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  const selectedPlaylist = useMemo(
    () => (selectedId ? playlists.find((p) => p.id === selectedId) : undefined),
    [playlists, selectedId],
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreatePlaylist(name.trim(), desc.trim() || 'Personal Sonora playlist');
    setName('');
    setDesc('');
    setShowCreate(false);
  };

  if (selectedPlaylist) {
    const playlistTracks = selectedPlaylist.trackIds
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));
    const totalSec = playlistTracks.reduce((sum, t) => sum + t.durationSec, 0);

    return (
      <div className="space-y-7 pb-8">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All Playlists</span>
        </button>

        <section
          className="rounded-3xl p-6 sm:p-8 lg:p-10 text-white"
          style={{
            background: `linear-gradient(135deg, ${selectedPlaylist.accentFrom} 0%, ${selectedPlaylist.accentTo} 60%, #090910 100%)`,
          }}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <div className="text-xs font-medium text-white/80">
                Playlist · <span className="font-mono tabular-nums">{playlistTracks.length}</span> songs ·{' '}
                <span className="font-mono tabular-nums">{formatTime(totalSec)}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                {selectedPlaylist.name}
              </h1>
              <p className="max-w-xl text-sm text-white/85">{selectedPlaylist.description}</p>
            </div>

            {!selectedPlaylist.isSystem && (
              <button
                type="button"
                onClick={() => {
                  onDeletePlaylist(selectedPlaylist.id);
                  setSelectedId(null);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-black/30 px-4 text-xs font-medium text-white ring-1 ring-white/25 hover:bg-rose-600/80 transition-colors self-start sm:self-auto"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Playlist</span>
              </button>
            )}
          </div>

          {playlistTracks.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlayTrack(playlistTracks[0], playlistTracks)}
                className="flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-zinc-950 hover:bg-zinc-100 transition-colors"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Play All</span>
              </button>
              <button
                type="button"
                onClick={() => onShuffleTracks(playlistTracks)}
                className="flex h-11 items-center gap-2 rounded-full bg-black/30 px-5 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-black/45 transition-colors"
              >
                <Shuffle className="h-4 w-4" />
                <span>Shuffle</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenReelsWithTracks(playlistTracks)}
                className="flex h-11 items-center gap-2 rounded-full bg-black/30 px-5 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-black/45 transition-colors"
              >
                <Film className="h-4 w-4" />
                <span>Reels Mode</span>
              </button>
            </div>
          )}
        </section>

        {playlistTracks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 py-12 text-center dark:border-white/15">
            <ListMusic className="mx-auto h-9 w-9 text-zinc-400" />
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              This playlist is empty. Tap the + icon on any track to add songs here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.05] rounded-2xl border border-black/[0.06] bg-white p-2 dark:divide-white/[0.05] dark:border-white/[0.06] dark:bg-[#0e0e16]">
            {playlistTracks.map((track, idx) => (
              <TrackRow
                key={track.id}
                index={idx}
                track={track}
                isActive={currentTrack?.id === track.id}
                isPlaying={isPlaying}
                isFavorite={favorites.includes(track.id)}
                onPlay={(t) => onPlayTrack(t, playlistTracks)}
                onToggleFavorite={onToggleFavorite}
                onAddToPlaylist={onAddToPlaylist}
                onArtistClick={onArtistClick}
                onRemove={() => onRemoveTrackFromPlaylist(selectedPlaylist.id, track.id)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Playlists
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Create personal collections across languages, moods, and genres.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 px-5 text-sm font-semibold text-white shadow-md shadow-violet-950/35 hover:opacity-95 transition-opacity self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="grid gap-3 rounded-2xl border border-black/[0.08] bg-white p-5 sm:grid-cols-[1fr_1fr_auto] dark:border-white/[0.08] dark:bg-[#101019]"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Playlist name (e.g. Gym Energy)"
            required
            className="rounded-xl border border-black/10 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 dark:border-white/10 dark:bg-[#090910] dark:text-white"
          />
          <input
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Short description..."
            className="rounded-xl border border-black/10 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 dark:border-white/10 dark:bg-[#090910] dark:text-white"
          />
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-500 px-6 py-2.5 text-sm font-semibold text-white whitespace-nowrap"
          >
            Create
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {playlists.map((pl) => {
          const count = pl.trackIds.filter((id) => tracks.some((t) => t.id === id)).length;
          return (
            <button
              key={pl.id}
              type="button"
              onClick={() => setSelectedId(pl.id)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-black/[0.06] bg-white text-left transition-all hover:border-violet-500/40 dark:border-white/[0.06] dark:bg-[#101019] dark:hover:bg-[#151522]"
            >
              <div
                className="relative flex h-36 items-end p-5"
                style={{
                  background: `linear-gradient(135deg, ${pl.accentFrom} 0%, ${pl.accentTo} 68%, #090910 100%)`,
                }}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-zinc-950 shadow-lg opacity-90 transition-transform duration-200 group-hover:scale-105">
                  <Play className="h-5 w-5 fill-current translate-x-[1px]" />
                </div>
                <span className="ml-auto font-mono text-xs tabular-nums text-white/90">
                  {count} songs
                </span>
              </div>
              <div className="p-4 space-y-1">
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-white truncate">
                  {pl.name}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                  {pl.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
