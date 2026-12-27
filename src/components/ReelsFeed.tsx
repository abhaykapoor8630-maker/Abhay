import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  ChevronDown,
  ChevronUp,
  Heart,
  ListPlus,
  Loader2,
  Pause,
  Play,
  Repeat,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BW_HERO_CINEMA } from '../data/bollywood2022';
import { Track } from '../types/music';
import { getAudioSourceCaption, isTrackUnavailable } from '../services/fullLengthAudio';
import { formatCompactCount, formatTime } from '../utils/storage';
import { TrackArtwork } from './Artwork';
import { SpectrumVisualizer } from './SpectrumVisualizer';

interface ReelsFeedProps {
  tracks: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  isResolving?: boolean;
  currentTime: number;
  duration: number;
  isMuted: boolean;
  favorites: string[];
  liked: string[];
  disliked: string[];
  autoAdvance: boolean;
  onSelectTrack: (track: Track, autoPlay?: boolean) => void;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: (trackId: string) => void;
  onToggleLike: (trackId: string) => void;
  onToggleDislike: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onShare: (track: Track) => void;
  onArtistClick: (artistId: string) => void;
  onToggleAutoAdvance: () => void;
}

type ReelFilter = 'All' | 'Bollywood 2022' | 'Hindi' | 'English' | 'Punjabi' | 'Haryanvi' | 'Favorites';
const REEL_FILTERS: ReelFilter[] = ['All', 'Bollywood 2022', 'Hindi', 'English', 'Punjabi', 'Haryanvi', 'Favorites'];

export const ReelsFeed: React.FC<ReelsFeedProps> = ({
  tracks,
  currentTrack,
  isPlaying,
  isResolving = false,
  currentTime,
  duration,
  isMuted,
  favorites,
  liked,
  disliked,
  autoAdvance,
  onSelectTrack,
  onTogglePlay,
  onSeek,
  onToggleMute,
  onToggleFavorite,
  onToggleLike,
  onToggleDislike,
  onAddToPlaylist,
  onShare,
  onArtistClick,
  onToggleAutoAdvance,
}) => {
  const [filter, setFilter] = useState<ReelFilter>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [pulseHeart, setPulseHeart] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const hasScrolledInitialRef = useRef(false);
  const suppressObserverRef = useRef(false);
  const prevTrackIdRef = useRef<string | null>(null);
  const prevFilterRef = useRef<ReelFilter>(filter);

  const feedTracks = useMemo(() => {
    if (filter === 'All') return tracks;
    if (filter === 'Favorites') return tracks.filter((t) => favorites.includes(t.id));
    if (filter === 'Bollywood 2022') return tracks.filter((t) => t.isBollywood2022);
    if (filter === 'English') {
      return tracks.filter((t) => ['English', 'Hollywood', 'International'].includes(t.language));
    }
    return tracks.filter((t) => t.language === filter);
  }, [tracks, filter, favorites]);

  useEffect(() => {
    if (prevFilterRef.current === filter) return;
    prevFilterRef.current = filter;
    suppressObserverRef.current = true;
    setActiveIndex(0);
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
    const timer = window.setTimeout(() => {
      suppressObserverRef.current = false;
    }, 250);
    return () => window.clearTimeout(timer);
  }, [filter]);

  // Align initial reel to the currently playing track without interrupting it
  useEffect(() => {
    if (hasScrolledInitialRef.current || !currentTrack) return;
    const idx = feedTracks.findIndex((t) => t.id === currentTrack.id);
    if (idx >= 0) {
      suppressObserverRef.current = true;
      if (idx > 0 && itemRefs.current[idx]) {
        itemRefs.current[idx]?.scrollIntoView({ behavior: 'auto' });
      }
      setActiveIndex(idx);
      const timer = window.setTimeout(() => {
        suppressObserverRef.current = false;
      }, 250);
      hasScrolledInitialRef.current = true;
      prevTrackIdRef.current = currentTrack.id;
      return () => window.clearTimeout(timer);
    }
    hasScrolledInitialRef.current = true;
    prevTrackIdRef.current = currentTrack.id;
  }, [currentTrack, feedTracks]);

  // Smoothly scroll to the next track when playback advances after a song finishes
  useEffect(() => {
    if (!hasScrolledInitialRef.current || !currentTrack) return;
    if (prevTrackIdRef.current === currentTrack.id) return;
    prevTrackIdRef.current = currentTrack.id;
    const idx = feedTracks.findIndex((t) => t.id === currentTrack.id);
    if (idx >= 0 && idx !== activeIndex && itemRefs.current[idx]) {
      suppressObserverRef.current = true;
      setActiveIndex(idx);
      itemRefs.current[idx]?.scrollIntoView({ behavior: 'smooth' });
      const timer = window.setTimeout(() => {
        suppressObserverRef.current = false;
      }, 450);
      return () => window.clearTimeout(timer);
    }
  }, [currentTrack, feedTracks, activeIndex]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || feedTracks.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (suppressObserverRef.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.65) {
            const idxAttr = entry.target.getAttribute('data-reel-index');
            const idx = idxAttr ? Number(idxAttr) : -1;
            if (idx >= 0 && idx < feedTracks.length) {
              setActiveIndex(idx);
              const targetTrack = feedTracks[idx];
              if (currentTrack?.id !== targetTrack.id) {
                prevTrackIdRef.current = targetTrack.id;
                onSelectTrack(targetTrack, true);
              }
            }
          }
        }
      },
      { root, threshold: [0.65] },
    );

    itemRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [feedTracks, currentTrack?.id, onSelectTrack]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(Math.min(feedTracks.length - 1, activeIndex + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(Math.max(0, activeIndex - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        onTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, feedTracks.length, onTogglePlay]);

  const scrollToIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(feedTracks.length - 1, idx));
    itemRefs.current[clamped]?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDoubleTap = (track: Track) => {
    if (!favorites.includes(track.id)) onToggleFavorite(track.id);
    setPulseHeart(true);
    setTimeout(() => setPulseHeart(false), 600);
  };

  return (
    <div className="relative h-[calc(100dvh-64px-64px)] lg:h-[100dvh] w-full overflow-hidden bg-black">
      {/* Top Filter Strip */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-3 bg-gradient-to-b from-black/85 via-black/45 to-transparent px-4 py-3.5 lg:px-6">
        <div className="pointer-events-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {REEL_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                filter === f
                  ? 'bg-white text-black'
                  : 'bg-white/10 text-neutral-200 backdrop-blur-md hover:bg-white/20'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleAutoAdvance}
          className={`pointer-events-auto hidden sm:flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 backdrop-blur-md transition-colors ${
            autoAdvance
              ? 'bg-white text-black'
              : 'bg-white/10 text-neutral-300 hover:bg-white/20'
          }`}
        >
          <Repeat className="h-3.5 w-3.5" />
          <span>{autoAdvance ? 'Auto-Next On' : 'Auto-Next Off'}</span>
        </button>
      </div>

      {/* Desktop Prev/Next */}
      {feedTracks.length > 1 && (
        <div className="hidden lg:flex flex-col gap-2 absolute right-6 top-1/2 -translate-y-1/2 z-20">
          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => scrollToIndex(activeIndex - 1)}
            aria-label="Previous reel"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md hover:bg-white hover:text-black disabled:opacity-25 transition-colors"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            disabled={activeIndex >= feedTracks.length - 1}
            onClick={() => scrollToIndex(activeIndex + 1)}
            aria-label="Next reel"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md hover:bg-white hover:text-black disabled:opacity-25 transition-colors"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
          <div className="text-center font-mono text-[11px] tabular-nums text-neutral-400 mt-1">
            {activeIndex + 1}/{feedTracks.length}
          </div>
        </div>
      )}

      {feedTracks.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-white">
          <Heart className="h-9 w-9 text-neutral-400" />
          <h3 className="font-display text-xl font-semibold">No tracks in {filter}</h3>
          <button
            type="button"
            onClick={() => setFilter('All')}
            className="mt-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black"
          >
            Show All Reels
          </button>
        </div>
      ) : (
        <div ref={containerRef} className="reels-snap-container h-full w-full overflow-y-scroll no-scrollbar">
          {feedTracks.map((track, idx) => {
            const isCurrent = currentTrack?.id === track.id;
            const playingThis = isCurrent && isPlaying;
            const loadingThis = isCurrent && isResolving;
            const isUnavailable = isTrackUnavailable(track);
            const isFav = favorites.includes(track.id);
            const isLiked = liked.includes(track.id);
            const isDisliked = disliked.includes(track.id);
            const effectiveTime = isCurrent ? currentTime : 0;
            const effectiveDur = isCurrent ? Math.max(1, duration) : Math.max(1, track.durationSec);
            const progressPct = Math.min(100, (effectiveTime / effectiveDur) * 100);

            return (
              <div
                key={track.id}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                data-reel-index={idx}
                className="reel-snap-item relative flex h-full w-full items-center justify-center overflow-hidden bg-black"
              >
                {/* Monochrome atmospheric backdrop */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  <img
                    src={track.coverImage || BW_HERO_CINEMA}
                    alt=""
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover opacity-25 grayscale blur-2xl scale-110 ${
                      playingThis ? 'ambient-motion' : ''
                    }`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/75" />
                </div>

                {/* Reel Stage */}
                <div
                  className="relative z-10 flex h-full w-full max-w-[1020px] flex-col justify-between px-4 pt-16 pb-5 sm:px-6 lg:flex-row lg:items-center lg:justify-center lg:gap-12 lg:py-16"
                  onDoubleClick={() => handleDoubleTap(track)}
                >
                  {/* Artwork */}
                  <div className="relative flex flex-1 flex-col items-center justify-center gap-5 lg:flex-none">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => (isCurrent ? onTogglePlay() : onSelectTrack(track, true))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') isCurrent ? onTogglePlay() : onSelectTrack(track, true);
                      }}
                      className="group relative aspect-square w-[min(74vw,340px)] sm:w-[340px] lg:w-[380px] cursor-pointer"
                    >
                      <div className="relative h-full w-full overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/20">
                        <TrackArtwork
                          track={track}
                          className={`h-full w-full transition-transform duration-700 ${
                            playingThis ? 'scale-[1.03]' : 'scale-100'
                          }`}
                        />

                        <div
                          className={`absolute inset-0 flex items-center justify-center bg-black/30 transition-opacity duration-200 ${
                            playingThis ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
                          }`}
                        >
                          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-black shadow-2xl transition-transform group-hover:scale-105">
                            {loadingThis ? (
                              <Loader2 className="h-7 w-7 animate-spin" />
                            ) : isUnavailable ? (
                              <Ban className="h-7 w-7" />
                            ) : playingThis ? (
                              <Pause className="h-7 w-7 fill-current" />
                            ) : (
                              <Play className="h-7 w-7 fill-current translate-x-[2px]" />
                            )}
                          </div>
                        </div>

                        {pulseHeart && isCurrent && (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                            <Heart className="h-24 w-24 fill-white text-white drop-shadow-2xl animate-ping" />
                          </div>
                        )}
                      </div>

                      {/* Subtle spinning vinyl peek disc */}
                      <div
                        className={`pointer-events-none absolute -right-5 bottom-6 hidden sm:flex h-20 w-20 items-center justify-center rounded-full bg-neutral-950 border border-white/25 shadow-xl vinyl-spin ${
                          playingThis ? '' : 'vinyl-paused'
                        }`}
                      >
                        <div className="h-8 w-8 rounded-full bg-white" />
                        <div className="absolute h-2.5 w-2.5 rounded-full bg-black" />
                      </div>
                    </div>

                    <div className="w-[min(74vw,320px)] lg:w-[360px]">
                      <SpectrumVisualizer isPlaying={playingThis} barCount={28} className="h-9" />
                    </div>
                  </div>

                  {/* Metadata & Controls */}
                  <div className="flex w-full items-end justify-between gap-4 lg:w-[400px] lg:flex-col lg:items-start lg:justify-center lg:gap-6 text-white">
                    <div className="min-w-0 flex-1 pr-2 lg:w-full lg:pr-0">
                      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-neutral-400">
                        <span>{track.movieName ? `${track.movieName} · 2022` : track.language}</span>
                        <span aria-hidden="true">·</span>
                        <span>{track.genre}</span>
                      </div>

                      <h2 className="mt-1.5 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
                        {track.title}
                      </h2>

                      <button
                        type="button"
                        onClick={() => onArtistClick(track.artistId)}
                        className="mt-1 text-sm sm:text-base text-neutral-300 hover:text-white transition-colors"
                      >
                        {track.singers || track.artistName}
                      </button>

                      <p className="mt-3 text-xs sm:text-sm text-neutral-400 leading-relaxed max-w-md">
                        {isUnavailable
                          ? 'Full-length playback is unavailable because no authorized stream exists for this song. Attach a licensed local file to play it.'
                          : track.moodLine}
                      </p>

                      {/* Progress Bar */}
                      <div className="mt-5 w-full text-white">
                        <input
                          type="range"
                          min={0}
                          max={effectiveDur}
                          step={0.5}
                          value={Math.min(effectiveTime, effectiveDur)}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (!isCurrent) onSelectTrack(track, true);
                            onSeek(val);
                          }}
                          aria-label="Seek song position"
                          className="sonora-range w-full text-white"
                          style={{
                            background: `linear-gradient(to right, #ffffff ${progressPct}%, rgba(255,255,255,0.22) ${progressPct}%)`,
                            height: '3px',
                            borderRadius: '9999px',
                          }}
                        />
                        <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums text-neutral-300">
                          <span>{formatTime(effectiveTime)}</span>
                          <span className="text-[10px] font-sans text-neutral-400">
                            {getAudioSourceCaption(track)}
                          </span>
                          <span>{formatTime(effectiveDur)}</span>
                        </div>
                      </div>

                      <div className="mt-5 hidden lg:flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => (isCurrent ? onTogglePlay() : onSelectTrack(track, true))}
                          disabled={loadingThis}
                          className="flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black hover:bg-neutral-200 transition-colors disabled:opacity-60"
                        >
                          {loadingThis ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : playingThis ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="h-4 w-4 fill-current" />
                          )}
                          <span>{isUnavailable ? 'Unavailable' : playingThis ? 'Pause' : 'Play'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(track.id)}
                          className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                            isFav
                              ? 'border-white bg-white text-black'
                              : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddToPlaylist(track)}
                          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 transition-colors"
                        >
                          <ListPlus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Action Rail */}
                    <div className="flex flex-col items-center gap-3.5 shrink-0 lg:flex-row lg:gap-5 lg:pt-2">
                      <button
                        type="button"
                        onClick={() => onToggleLike(track.id)}
                        className="flex flex-col items-center gap-1"
                        aria-label={isLiked ? 'Unlike' : 'Like'}
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                            isLiked ? 'bg-white text-black' : 'bg-white/12 text-white hover:bg-white/25'
                          }`}
                        >
                          <ThumbsUp className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-neutral-300">
                          {formatCompactCount(track.likes + (isLiked ? 1 : 0))}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleDislike(track.id)}
                        className="flex flex-col items-center gap-1"
                        aria-label="Dislike"
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                            isDisliked ? 'bg-neutral-200 text-black' : 'bg-white/12 text-white hover:bg-white/25'
                          }`}
                        >
                          <ThumbsDown className={`h-5 w-5 ${isDisliked ? 'fill-current' : ''}`} />
                        </span>
                        <span className="text-[10px] text-neutral-400">Dislike</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleFavorite(track.id)}
                        className="flex lg:hidden flex-col items-center gap-1"
                        aria-label="Save to favorites"
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                            isFav ? 'bg-white text-black' : 'bg-white/12 text-white hover:bg-white/25'
                          }`}
                        >
                          <Heart className={`h-5 w-5 ${isFav ? 'fill-current' : ''}`} />
                        </span>
                        <span className="text-[10px] text-neutral-400">{isFav ? 'Saved' : 'Save'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onAddToPlaylist(track)}
                        className="flex lg:hidden flex-col items-center gap-1"
                        aria-label="Add to playlist"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md hover:bg-white/25">
                          <ListPlus className="h-5 w-5" />
                        </span>
                        <span className="text-[10px] text-neutral-400">List</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onShare(track)}
                        className="flex flex-col items-center gap-1"
                        aria-label="Share"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md hover:bg-white/25">
                          <Share2 className="h-5 w-5" />
                        </span>
                        <span className="text-[10px] text-neutral-400">Share</span>
                      </button>

                      <button
                        type="button"
                        onClick={onToggleMute}
                        className="flex flex-col items-center gap-1"
                        aria-label={isMuted ? 'Unmute' : 'Mute'}
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-md hover:bg-white/25">
                          {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                        </span>
                        <span className="text-[10px] text-neutral-400">{isMuted ? 'Muted' : 'Sound'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
