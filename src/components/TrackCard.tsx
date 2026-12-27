import React from 'react';
import { Heart, Loader2, Pause, Play, Plus, Ban } from 'lucide-react';
import { Track } from '../types/music';
import { isTrackUnavailable } from '../services/fullLengthAudio';
import { formatTime } from '../utils/storage';
import { TrackArtwork } from './Artwork';

interface TrackCardProps {
  track: Track;
  isActive: boolean;
  isPlaying: boolean;
  isFavorite: boolean;
  onPlay: (track: Track) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onArtistClick: (artistId: string) => void;
}

export const TrackCard: React.FC<TrackCardProps> = ({
  track,
  isActive,
  isPlaying,
  isFavorite,
  onPlay,
  onToggleFavorite,
  onAddToPlaylist,
  onArtistClick,
}) => {
  const activePlaying = isActive && isPlaying;
  const isUnavailable = isTrackUnavailable(track);
  const isResolving = isActive && track.audioStatus === 'resolving';

  return (
    <div className="group flex flex-col gap-3 rounded-xl bg-white p-3 transition-colors duration-200 border border-black/[0.08] hover:border-black/25 dark:bg-[#0e0e0e] dark:border-white/[0.08] dark:hover:bg-[#151515] dark:hover:border-white/25">
      <div className="relative aspect-square w-full overflow-hidden rounded-lg">
        <TrackArtwork track={track} className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]" />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

        <button
          type="button"
          onClick={() => onPlay(track)}
          disabled={isResolving}
          aria-label={
            isUnavailable
              ? `Audio unavailable for ${track.title}`
              : activePlaying
                ? `Pause ${track.title}`
                : `Play ${track.title}`
          }
          className={`absolute right-2.5 bottom-2.5 flex h-10 w-10 items-center justify-center rounded-full shadow-lg transition-all duration-200 hover:scale-105 ${
            isUnavailable
              ? 'bg-neutral-800/90 text-neutral-300'
              : 'bg-white text-black'
          } ${
            activePlaying || isUnavailable
              ? 'opacity-100 translate-y-0'
              : 'opacity-95 md:opacity-0 md:translate-y-1 md:group-hover:opacity-100 md:group-hover:translate-y-0'
          }`}
        >
          {isResolving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isUnavailable ? (
            <Ban className="h-4 w-4" />
          ) : activePlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : (
            <Play className="h-4 w-4 fill-current translate-x-[1px]" />
          )}
        </button>

        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(track.id);
            }}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-sm hover:bg-black transition-colors"
          >
            <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-white text-white' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAddToPlaylist(track);
            }}
            aria-label="Add to playlist"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur-sm hover:bg-black transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="min-w-0 flex flex-col gap-0.5 px-0.5 pb-0.5">
        <button
          type="button"
          onClick={() => onPlay(track)}
          className={`text-left text-sm font-semibold truncate transition-colors ${
            isActive ? 'text-black dark:text-white underline decoration-1 underline-offset-4' : 'text-neutral-900 dark:text-neutral-100'
          }`}
        >
          {track.title}
        </button>
        <button
          type="button"
          onClick={() => onArtistClick(track.artistId)}
          className="text-left text-xs text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white truncate transition-colors"
        >
          {track.artistName}
        </button>
        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-neutral-500 truncate">
          <span className="truncate">{track.movieName || track.language}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums shrink-0">
            {isUnavailable ? 'Unavailable' : formatTime(track.durationSec)}
          </span>
        </div>
      </div>
    </div>
  );
};
