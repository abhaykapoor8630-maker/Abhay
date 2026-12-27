import React, { useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { Playlist, Track } from '../types/music';
import { TrackArtwork } from './Artwork';

interface PlaylistModalProps {
  track: Track | null;
  playlists: Playlist[];
  onClose: () => void;
  onToggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  onCreatePlaylist: (name: string, description: string, initialTrackId?: string) => void;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  track,
  playlists,
  onClose,
  onToggleTrackInPlaylist,
  onCreatePlaylist,
}) => {
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);

  if (!track) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed, `Curated playlist starting with ${track.title}`, track.id);
    setNewName('');
    setCreating(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Add to playlist"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-black/10 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#0e0e0e]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
              <TrackArtwork track={track} className="h-full w-full" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold text-black dark:text-white truncate">
                Add to Playlist
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                {track.title} · {track.singers || track.artistName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 hover:bg-black/5 hover:text-black dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 max-h-64 space-y-1.5 overflow-y-auto pr-1">
          {playlists.map((pl) => {
            const exists = pl.trackIds.includes(track.id);
            return (
              <button
                key={pl.id}
                type="button"
                onClick={() => onToggleTrackInPlaylist(pl.id, track.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                  exists
                    ? 'bg-black/8 text-black dark:bg-white/12 dark:text-white'
                    : 'hover:bg-black/[0.04] text-neutral-800 dark:hover:bg-white/[0.06] dark:text-neutral-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="h-9 w-9 shrink-0 rounded-md border border-black/10 dark:border-white/15"
                    style={{ background: `linear-gradient(135deg, ${pl.accentFrom}, ${pl.accentTo})` }}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{pl.name}</div>
                    <div className="text-[11px] text-neutral-500 font-mono tabular-nums">
                      {pl.trackIds.length} songs
                    </div>
                  </div>
                </div>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                    exists
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'border border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  {exists && <Check className="h-3.5 w-3.5" />}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 border-t border-black/10 pt-4 dark:border-white/10">
          {!creating ? (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-black/[0.05] py-2.5 text-sm font-medium text-black hover:bg-black/[0.09] dark:bg-white/[0.08] dark:text-white dark:hover:bg-white/[0.14] transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Create New Playlist</span>
            </button>
          ) : (
            <form onSubmit={handleCreate} className="flex items-center gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Playlist name..."
                autoFocus
                className="flex-1 rounded-xl border border-black/15 bg-neutral-50 px-3.5 py-2 text-sm text-black placeholder:text-neutral-400 dark:border-white/15 dark:bg-[#161616] dark:text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-black px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-black"
              >
                Create
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
