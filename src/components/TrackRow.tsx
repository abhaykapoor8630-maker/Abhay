import React from 'react';
import { Ban, Heart, Loader2, Pause, Play, Plus, Trash2, Upload } from 'lucide-react';
import { Track } from '../types/music';
import { isTrackUnavailable } from '../services/fullLengthAudio';
import { formatCompactCount, formatTime } from '../utils/storage';
import { TrackArtwork } from './Artwork';

interface TrackRowProps {
  index?: number;
  track: Track;
  isActive: boolean;
  isPlaying: boolean;
  isFavorite: boolean;
  onPlay: (track: Track) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onArtistClick: (artistId: string) => void;
  onAttachAudio?: (track: Track) => void;
  onRemove?: () => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  index,
  track,
  isActive,
  isPlaying,
  isFavorite,
  onPlay,
  onToggleFavorite,
  onAddToPlaylist,
  onArtistClick,
  onAttachAudio,
  onRemove,
}) => {
  const activePlaying = isActive && isPlaying;
  const isUnavailable = isTrackUnavailable(track);
  const isResolving = isActive && track.audioStatus === 'resolving';

  return (
    <div
      className={`group flex items-center gap-3 rounded-lg px-2.5 sm:px-3 py-2.5 transition-colors duration-150 ${
        isActive
          ? 'bg-black/[0.06] dark:bg-white/[0.09]'
          : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
      }`}
    >
      <div className="flex w-8 shrink-0 items-center justify-center">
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
          className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
            isUnavailable
              ? 'text-neutral-400 hover:text-neutral-600 dark:text-neutral-500'
              : activePlaying || isActive
                ? 'bg-black text-white dark:bg-white dark:text-black'
                : 'text-neutral-600 hover:bg-black hover:text-white dark:text-neutral-300 dark:hover:bg-white dark:hover:text-black'
          }`}
        >
          {isResolving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isUnavailable ? (
            <Ban className="h-4 w-4" />
          ) : activePlaying ? (
            <Pause className="h-4 w-4 fill-current" />
          ) : isActive ? (
            <Play className="h-4 w-4 fill-current translate-x-[1px]" />
          ) : (
            <>
              <span className="font-mono text-xs tabular-nums group-hover:hidden">
                {typeof index === 'number' ? index + 1 : '·'}
              </span>
              <Play className="hidden h-4 w-4 fill-current group-hover:block translate-x-[1px]" />
            </>
          )}
        </button>
      </div>

      <button
        type="button"
        onClick={() => onPlay(track)}
        className="h-11 w-11 shrink-0 overflow-hidden rounded-md bg-neutral-900"
        aria-label={`Play ${track.title}`}
      >
        <TrackArtwork track={track} className="h-full w-full" />
      </button>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onPlay(track)}
          className={`block max-w-full truncate text-left text-sm font-semibold ${
            isActive ? 'text-black dark:text-white' : 'text-neutral-900 dark:text-neutral-100'
          }`}
        >
          {track.title}
        </button>
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
          <button
            type="button"
            onClick={() => onArtistClick(track.artistId)}
            className="hover:text-black dark:hover:text-white truncate max-w-[200px] transition-colors"
          >
            {track.singers || track.artistName}
          </button>
          {track.movieName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate max-w-[160px] text-neutral-600 dark:text-neutral-300">
                {track.movieName}
              </span>
            </>
          )}
        </div>
        {isUnavailable && (
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
            <span>Full-length playback unavailable (no authorized stream)</span>
            {onAttachAudio && (
              <button
                type="button"
                onClick={() => onAttachAudio(track)}
                className="inline-flex items-center gap-1 font-medium text-neutral-900 underline underline-offset-2 hover:opacity-75 dark:text-white"
              >
                <Upload className="h-3 w-3" />
                <span>Attach file</span>
              </button>
            )}
          </div>
        )}
      </div>

      <span className="hidden lg:inline-block w-24 text-right font-mono text-[11px] tabular-nums text-neutral-500">
        {isUnavailable
          ? 'Unavailable'
          : track.audioType === 'local'
            ? 'Local File'
            : track.audioType === 'stream'
              ? 'Full Stream'
              : formatCompactCount(track.plays)}
      </span>

      <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onToggleFavorite(track.id)}
          aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-colors"
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current text-black dark:text-white' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => onAddToPlaylist(track)}
          aria-label="Add to playlist"
          className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-colors"
        >
          <Plus className="h-4 w-4" />
        </button>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label="Remove from playlist"
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 hover:text-black dark:hover:text-white transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <span className="hidden sm:inline-block w-12 text-right font-mono text-xs tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
        {isUnavailable ? '—' : formatTime(track.durationSec)}
      </span>
    </div>
  );
};
