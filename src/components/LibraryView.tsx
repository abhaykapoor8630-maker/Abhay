import React, { useMemo, useState } from 'react';
import { ArrowLeft, Film, Heart, History, ListMusic, Play, Plus, Shuffle, Trash2 } from 'lucide-react';
import { HistoryEntry, Movie, Playlist, Track } from '../types/music';
import { formatTime } from '../utils/storage';
import { MoviePoster } from './MoviePoster';
import { TrackRow } from './TrackRow';

export type LibraryTab = 'favorites' | 'recent' | 'playlists' | 'movies';

interface LibraryViewProps {
  initialTab?: LibraryTab;
  movies: Movie[];
  tracks: Track[];
  favorites: string[];
  history: HistoryEntry[];
  playlists: Playlist[];
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onShuffleTracks: (queue: Track[]) => void;
  onOpenReels: (queue: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onCreatePlaylist: (name: string, description: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  onClearHistory: () => void;
  onArtistClick: (artistId: string) => void;
  onAttachAudio: (track: Track) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  initialTab = 'favorites',
  movies,
  tracks,
  favorites,
  history,
  playlists,
  currentTrack,
  isPlaying,
  onPlayTrack,
  onShuffleTracks,
  onOpenReels,
  onToggleFavorite,
  onAddToPlaylist,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveTrackFromPlaylist,
  onClearHistory,
  onArtistClick,
  onAttachAudio,
}) => {
  const [tab, setTab] = useState<LibraryTab>(initialTab);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [plName, setPlName] = useState('');
  const [plDesc, setPlDesc] = useState('');

  const favTracks = useMemo(() => tracks.filter((t) => favorites.includes(t.id)), [tracks, favorites]);

  const recentTracks = useMemo(() => {
    const out: Track[] = [];
    const seen = new Set<string>();
    for (const h of history) {
      if (seen.has(h.trackId)) continue;
      const tr = tracks.find((t) => t.id === h.trackId);
      if (tr) {
        seen.add(h.trackId);
        out.push(tr);
      }
    }
    return out;
  }, [history, tracks]);

  const selectedPlaylist = useMemo(
    () => (selectedPlaylistId ? playlists.find((p) => p.id === selectedPlaylistId) : undefined),
    [playlists, selectedPlaylistId],
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plName.trim()) return;
    onCreatePlaylist(plName.trim(), plDesc.trim() || 'Personal monochrome playlist');
    setPlName('');
    setPlDesc('');
    setShowCreate(false);
  };

  const tabs: Array<{ id: LibraryTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'favorites', label: 'Favorites', icon: Heart },
    { id: 'recent', label: 'Recently Played', icon: History },
    { id: 'playlists', label: 'Playlists', icon: ListMusic },
    { id: 'movies', label: '2022 Movies', icon: Film },
  ];

  return (
    <div className="space-y-7 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-black dark:text-white">
            Your Library
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            Favorites, recently played history, custom playlists, and saved 2022 movies.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTab('playlists');
            setSelectedPlaylistId(null);
            setShowCreate(true);
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-black px-5 text-xs font-semibold text-white dark:bg-white dark:text-black self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Playlist</span>
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-black/10 pb-3 dark:border-white/10">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                if (id !== 'playlists') setSelectedPlaylistId(null);
              }}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'text-neutral-600 hover:bg-black/5 hover:text-black dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Favorites Tab */}
      {tab === 'favorites' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs tabular-nums text-neutral-500">
              {favTracks.length} saved songs
            </span>
            {favTracks.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPlayTrack(favTracks[0], favTracks)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black px-4 text-xs font-semibold text-white dark:bg-white dark:text-black"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play All</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShuffleTracks(favTracks)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/15 px-4 text-xs font-medium text-black dark:border-white/15 dark:text-white"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Shuffle</span>
                </button>
              </div>
            )}
          </div>

          {favTracks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-black/15 py-12 text-center text-sm text-neutral-500 dark:border-white/15">
              Tap the heart icon on any song to save it to Favorites.
            </div>
          ) : (
            <div className="divide-y divide-black/[0.06] rounded-xl border border-black/10 bg-white p-2 dark:divide-white/[0.06] dark:border-white/10 dark:bg-[#0d0d0d]">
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
                  onAttachAudio={onAttachAudio}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Recently Played Tab */}
      {tab === 'recent' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs tabular-nums text-neutral-500">
              {recentTracks.length} recently played
            </span>
            {recentTracks.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-black dark:hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear History</span>
              </button>
            )}
          </div>

          {recentTracks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-black/15 py-12 text-center text-sm text-neutral-500 dark:border-white/15">
              Your listening history will appear here once you play songs.
            </div>
          ) : (
            <div className="divide-y divide-black/[0.06] rounded-xl border border-black/10 bg-white p-2 dark:divide-white/[0.06] dark:border-white/10 dark:bg-[#0d0d0d]">
              {recentTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  index={idx}
                  track={track}
                  isActive={currentTrack?.id === track.id}
                  isPlaying={isPlaying}
                  isFavorite={favorites.includes(track.id)}
                  onPlay={(t) => onPlayTrack(t, recentTracks)}
                  onToggleFavorite={onToggleFavorite}
                  onAddToPlaylist={onAddToPlaylist}
                  onArtistClick={onArtistClick}
                  onAttachAudio={onAttachAudio}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Playlists Tab */}
      {tab === 'playlists' && (
        <div className="space-y-6">
          {showCreate && (
            <form
              onSubmit={handleCreate}
              className="grid gap-3 rounded-xl border border-black/12 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] dark:border-white/12 dark:bg-[#111111]"
            >
              <input
                type="text"
                value={plName}
                onChange={(e) => setPlName(e.target.value)}
                placeholder="Playlist name..."
                required
                autoFocus
                className="rounded-lg border border-black/15 bg-neutral-50 px-3 py-2 text-sm text-black placeholder:text-neutral-400 dark:border-white/15 dark:bg-[#1a1a1a] dark:text-white"
              />
              <input
                type="text"
                value={plDesc}
                onChange={(e) => setPlDesc(e.target.value)}
                placeholder="Description..."
                className="rounded-lg border border-black/15 bg-neutral-50 px-3 py-2 text-sm text-black placeholder:text-neutral-400 dark:border-white/15 dark:bg-[#1a1a1a] dark:text-white"
              />
              <button
                type="submit"
                className="rounded-lg bg-black px-5 py-2 text-sm font-semibold text-white dark:bg-white dark:text-black"
              >
                Create
              </button>
            </form>
          )}

          {selectedPlaylist ? (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => setSelectedPlaylistId(null)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>All Playlists</span>
              </button>

              {(() => {
                const plTracks = selectedPlaylist.trackIds
                  .map((id) => tracks.find((t) => t.id === id))
                  .filter((t): t is Track => Boolean(t));
                const totalSec = plTracks.reduce((sum, t) => sum + t.durationSec, 0);

                return (
                  <>
                    <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-neutral-800 via-neutral-900 to-black p-6 sm:p-8 text-white">
                      <div className="font-mono text-xs text-neutral-400">
                        Playlist · {plTracks.length} songs · {formatTime(totalSec)}
                      </div>
                      <h2 className="mt-1 font-display text-3xl font-bold">{selectedPlaylist.name}</h2>
                      <p className="mt-1 text-sm text-neutral-300">{selectedPlaylist.description}</p>

                      <div className="mt-5 flex flex-wrap items-center gap-2.5">
                        {plTracks.length > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => onPlayTrack(plTracks[0], plTracks)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-xs font-semibold text-black"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>Play All</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onShuffleTracks(plTracks)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 px-4 text-xs font-medium text-white"
                            >
                              <Shuffle className="h-3.5 w-3.5" />
                              <span>Shuffle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenReels(plTracks)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 px-4 text-xs font-medium text-white"
                            >
                              <Film className="h-3.5 w-3.5" />
                              <span>Reels</span>
                            </button>
                          </>
                        )}
                        {!selectedPlaylist.isSystem && (
                          <button
                            type="button"
                            onClick={() => {
                              onDeletePlaylist(selectedPlaylist.id);
                              setSelectedPlaylistId(null);
                            }}
                            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 px-4 text-xs font-medium text-neutral-200 hover:bg-white hover:text-black transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-black/[0.06] rounded-xl border border-black/10 bg-white p-2 dark:divide-white/[0.06] dark:border-white/10 dark:bg-[#0d0d0d]">
                      {plTracks.length === 0 ? (
                        <p className="py-10 text-center text-sm text-neutral-500">
                          Empty playlist. Tap + on any song to add it here.
                        </p>
                      ) : (
                        plTracks.map((track, idx) => (
                          <TrackRow
                            key={track.id}
                            index={idx}
                            track={track}
                            isActive={currentTrack?.id === track.id}
                            isPlaying={isPlaying}
                            isFavorite={favorites.includes(track.id)}
                            onPlay={(t) => onPlayTrack(t, plTracks)}
                            onToggleFavorite={onToggleFavorite}
                            onAddToPlaylist={onAddToPlaylist}
                            onArtistClick={onArtistClick}
                            onAttachAudio={onAttachAudio}
                            onRemove={() => onRemoveTrackFromPlaylist(selectedPlaylist.id, track.id)}
                          />
                        ))
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {playlists.map((pl) => {
                const count = pl.trackIds.filter((id) => tracks.some((t) => t.id === id)).length;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => setSelectedPlaylistId(pl.id)}
                    className="group overflow-hidden rounded-xl border border-black/10 bg-white text-left transition-colors hover:border-black/35 dark:border-white/10 dark:bg-[#0e0e0e] dark:hover:border-white/35"
                  >
                    <div
                      className="flex h-32 items-end justify-between p-5"
                      style={{
                        background: `linear-gradient(135deg, ${pl.accentFrom}, ${pl.accentTo})`,
                      }}
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-black transition-transform group-hover:scale-105">
                        <Play className="h-4 w-4 fill-current translate-x-[1px]" />
                      </div>
                      <span className="font-mono text-xs tabular-nums text-white/80">
                        {count} songs
                      </span>
                    </div>
                    <div className="p-4">
                      <h3 className="font-display text-base font-bold text-black dark:text-white truncate">
                        {pl.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-neutral-500 line-clamp-2">{pl.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 2022 Movies Tab */}
      {tab === 'movies' && (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {movies.map((m) => {
            const mTracks = m.songIds
              .map((id) => tracks.find((t) => t.id === id))
              .filter((t): t is Track => Boolean(t));
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => mTracks.length > 0 && onPlayTrack(mTracks[0], mTracks)}
                className="group overflow-hidden rounded-xl border border-black/10 bg-white text-left dark:border-white/10 dark:bg-[#0e0e0e]"
              >
                <div className="aspect-[3/4] overflow-hidden">
                  <MoviePoster movie={m} className="h-full w-full" />
                </div>
                <div className="p-3">
                  <div className="truncate text-sm font-semibold text-black dark:text-white">
                    {m.title}
                  </div>
                  <div className="text-[11px] text-neutral-500 truncate">
                    {m.composer.split(',')[0]} · {mTracks.length} songs
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
