import React from 'react';
import {
  Film,
  Heart,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RepeatMode, Track } from '../types/music';
import { getAudioSourceCaption } from '../services/fullLengthAudio';
import { formatTime } from '../utils/storage';
import { TrackArtwork } from './Artwork';

interface PlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  isResolving?: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isFavorite: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (trackId: string) => void;
  onOpenReels: () => void;
  onArtistClick: (artistId: string) => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  track,
  isPlaying,
  isResolving = false,
  currentTime,
  duration,
  volume,
  isMuted,
  shuffle,
  repeat,
  isFavorite,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onOpenReels,
  onArtistClick,
}) => {
  if (!track) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const effVol = isMuted ? 0 : volume;
  const sourceCaption = getAudioSourceCaption(track);

  return (
    <div className="fixed left-0 right-0 bottom-16 lg:bottom-0 z-40 border-t border-black/10 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-[#080808]/95">
      <div className="h-[2px] w-full bg-neutral-200 dark:bg-neutral-800 lg:hidden">
        <div
          className="h-full bg-black dark:bg-white transition-[width] duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="mx-auto flex h-[70px] lg:h-[82px] max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-5 lg:px-6">
        {/* Track Info */}
        <div className="flex min-w-0 flex-1 items-center gap-3 lg:w-[29%] lg:flex-none">
          <button
            type="button"
            onClick={onOpenReels}
            className="h-11 w-11 lg:h-12 lg:w-12 shrink-0 overflow-hidden rounded-md ring-1 ring-black/10 dark:ring-white/15"
            aria-label="Open Music Reels"
          >
            <TrackArtwork track={track} className="h-full w-full" />
          </button>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={onOpenReels}
              className="block max-w-full truncate text-left text-sm font-semibold text-black hover:underline dark:text-white"
            >
              {track.title}
            </button>
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 truncate">
              <button
                type="button"
                onClick={() => onArtistClick(track.artistId)}
                className="hover:text-black dark:hover:text-white truncate transition-colors"
              >
                {track.singers || track.artistName}
              </button>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="hidden sm:inline text-[11px] truncate">{sourceCaption}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onToggleFavorite(track.id)}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-colors"
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current text-black dark:text-white' : ''}`} />
          </button>
        </div>

        {/* Center Controls + Progress */}
        <div className="flex items-center gap-2 lg:flex-1 lg:flex-col lg:justify-center lg:gap-1.5 lg:max-w-xl">
          <div className="flex items-center gap-1 sm:gap-2.5">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              className={`hidden sm:flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                shuffle
                  ? 'text-black dark:text-white bg-black/10 dark:bg-white/15'
                  : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              <Shuffle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous song"
              className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 hover:text-black dark:text-neutral-300 dark:hover:text-white transition-colors"
            >
              <SkipBack className="h-5 w-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              disabled={isResolving}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-black text-white dark:bg-white dark:text-black shadow-md transition-transform duration-150 hover:scale-105 active:scale-95 disabled:opacity-60"
            >
              {isResolving ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current translate-x-[1px]" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next song"
              className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-700 hover:text-black dark:text-neutral-300 dark:hover:text-white transition-colors"
            >
              <SkipForward className="h-5 w-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={`hidden sm:flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                repeat !== 'off'
                  ? 'text-black dark:text-white bg-black/10 dark:bg-white/15'
                  : 'text-neutral-500 hover:text-black dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              {repeat === 'one' ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
            </button>
          </div>

          <div className="hidden lg:flex w-full items-center gap-2.5 text-black dark:text-white">
            <span className="w-10 text-right font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(1, duration)}
              step={0.5}
              value={Math.min(currentTime, duration)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek track position"
              className="sonora-range flex-1 text-black dark:text-white"
              style={{
                background: `linear-gradient(to right, currentColor ${progressPct}%, rgba(163,163,163,0.3) ${progressPct}%)`,
                height: '3px',
                borderRadius: '9999px',
              }}
            />
            <span className="w-10 font-mono text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right Volume + Reels */}
        <div className="hidden lg:flex w-[26%] items-center justify-end gap-3 text-black dark:text-white">
          <button
            type="button"
            onClick={onOpenReels}
            className="flex items-center gap-1.5 rounded-full border border-black/15 px-3.5 py-1.5 text-xs font-medium text-neutral-800 hover:bg-black hover:text-white dark:border-white/20 dark:text-neutral-200 dark:hover:bg-white dark:hover:text-black transition-colors whitespace-nowrap shrink-0"
          >
            <Film className="h-3.5 w-3.5" />
            <span>Reels</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-colors"
          >
            {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={effVol}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Volume"
            className="sonora-range w-24 text-black dark:text-white"
            style={{
              background: `linear-gradient(to right, currentColor ${effVol * 100}%, rgba(163,163,163,0.3) ${effVol * 100}%)`,
              height: '3px',
              borderRadius: '9999px',
            }}
          />
        </div>
      </div>
    </div>
  );
};
