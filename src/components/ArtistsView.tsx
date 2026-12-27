import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, Play, Shuffle, UserPlus } from 'lucide-react';
import { Artist, ArtistRegion, Track } from '../types/music';
import { ArtistAvatar } from './Artwork';
import { TrackRow } from './TrackRow';

interface ArtistsViewProps {
  artists: Artist[];
  tracks: Track[];
  selectedArtistId: string | null;
  followedArtists: string[];
  currentTrack: Track | null;
  isPlaying: boolean;
  favorites: string[];
  onSelectArtist: (artistId: string | null) => void;
  onToggleFollow: (artistId: string) => void;
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onShuffleTracks: (queue: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
}

export const ArtistsView: React.FC<ArtistsViewProps> = ({
  artists,
  tracks,
  selectedArtistId,
  followedArtists,
  currentTrack,
  isPlaying,
  favorites,
  onSelectArtist,
  onToggleFollow,
  onPlayTrack,
  onShuffleTracks,
  onToggleFavorite,
  onAddToPlaylist,
}) => {
  const [region, setRegion] = useState<'All' | ArtistRegion>('All');

  const selectedArtist = useMemo(
    () => (selectedArtistId ? artists.find((a) => a.id === selectedArtistId) : undefined),
    [artists, selectedArtistId],
  );

  const visibleArtists = useMemo(
    () => (region === 'All' ? artists : artists.filter((a) => a.region === region)),
    [artists, region],
  );

  if (selectedArtist) {
    const artistTracks = tracks.filter((t) => t.artistId === selectedArtist.id);
    const isFollowed = followedArtists.includes(selectedArtist.id);
    const related = artists
      .filter((a) => a.id !== selectedArtist.id && a.region === selectedArtist.region)
      .slice(0, 5);

    return (
      <div className="space-y-8 pb-8">
        <button
          type="button"
          onClick={() => onSelectArtist(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Artists</span>
        </button>

        {/* Artist Hero */}
        <section
          className="relative overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10 text-white"
          style={{
            background: `linear-gradient(135deg, ${selectedArtist.accentFrom} 0%, ${selectedArtist.accentTo} 58%, #090910 100%)`,
          }}
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <ArtistAvatar
              artist={selectedArtist}
              className="h-28 w-28 sm:h-36 sm:w-36 shrink-0 ring-4 ring-white/20 shadow-2xl"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="text-xs font-medium text-white/85">
                {selectedArtist.region} Artist · {selectedArtist.origin} · {selectedArtist.monthlyListeners} monthly listeners
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
                {selectedArtist.name}
              </h1>
              <p className="max-w-2xl text-sm sm:text-base text-white/85 leading-relaxed">
                {selectedArtist.bio}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {artistTracks.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => onPlayTrack(artistTracks[0], artistTracks)}
                      className="flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-zinc-950 hover:bg-zinc-100 transition-colors"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Play All</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onShuffleTracks(artistTracks)}
                      className="flex h-11 items-center gap-2 rounded-full bg-black/30 px-5 text-sm font-semibold text-white backdrop-blur-md ring-1 ring-white/25 hover:bg-black/45 transition-colors"
                    >
                      <Shuffle className="h-4 w-4" />
                      <span>Shuffle</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onToggleFollow(selectedArtist.id)}
                  className={`flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${
                    isFollowed
                      ? 'bg-violet-500/40 text-white ring-1 ring-white/40'
                      : 'bg-black/30 text-white ring-1 ring-white/25 hover:bg-black/45'
                  }`}
                >
                  {isFollowed ? <Check className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                  <span>{isFollowed ? 'Following' : 'Follow'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Tracks */}
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-white">
            Featured Full-Length Tracks
          </h2>
          {artistTracks.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              No studio tracks assigned to this artist yet.
            </p>
          ) : (
            <div className="divide-y divide-black/[0.05] rounded-2xl border border-black/[0.06] bg-white p-2 dark:divide-white/[0.05] dark:border-white/[0.06] dark:bg-[#0e0e16]">
              {artistTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  index={idx}
                  track={track}
                  isActive={currentTrack?.id === track.id}
                  isPlaying={isPlaying}
                  isFavorite={favorites.includes(track.id)}
                  onPlay={(t) => onPlayTrack(t, artistTracks)}
                  onToggleFavorite={onToggleFavorite}
                  onAddToPlaylist={onAddToPlaylist}
                  onArtistClick={(id) => onSelectArtist(id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Related Artists */}
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-zinc-900 dark:text-white">
            Similar {selectedArtist.region} Artists
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {related.map((artist) => (
              <button
                key={artist.id}
                type="button"
                onClick={() => onSelectArtist(artist.id)}
                className="flex flex-col items-center gap-3 rounded-2xl border border-black/[0.06] bg-white p-4 text-center transition-colors hover:border-violet-500/40 dark:border-white/[0.06] dark:bg-[#101019] dark:hover:bg-[#151522]"
              >
                <ArtistAvatar artist={artist} className="h-24 w-24" />
                <div className="min-w-0 w-full">
                  <div className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                    {artist.name}
                  </div>
                  <div className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {artist.styleTag}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Artists
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Explore Indian and International singers shaping global sound.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl bg-zinc-200/70 p-1 dark:bg-white/[0.06]">
          {(['All', 'Indian', 'International'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                region === r
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-violet-600 dark:text-white'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {visibleArtists.map((artist) => {
          const isFollowed = followedArtists.includes(artist.id);
          return (
            <div
              key={artist.id}
              className="group flex flex-col items-center gap-3 rounded-2xl border border-black/[0.06] bg-white p-5 text-center transition-colors hover:border-violet-500/40 dark:border-white/[0.06] dark:bg-[#101019] dark:hover:bg-[#151522]"
            >
              <button
                type="button"
                onClick={() => onSelectArtist(artist.id)}
                className="flex flex-col items-center gap-3 w-full"
              >
                <ArtistAvatar
                  artist={artist}
                  className="h-24 w-24 sm:h-28 sm:w-28 transition-transform duration-200 group-hover:scale-[1.04]"
                />
                <div className="min-w-0 w-full">
                  <div className="truncate text-base font-semibold text-zinc-900 dark:text-white">
                    {artist.name}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {artist.region} · {artist.primaryLanguage}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] tabular-nums text-zinc-500">
                    {artist.monthlyListeners} listeners
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onToggleFollow(artist.id)}
                className={`mt-1 w-full rounded-xl py-2 text-xs font-medium transition-colors ${
                  isFollowed
                    ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
                    : 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200 dark:bg-white/[0.07] dark:text-zinc-200 dark:hover:bg-white/[0.12]'
                }`}
              >
                {isFollowed ? 'Following' : 'Follow'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
