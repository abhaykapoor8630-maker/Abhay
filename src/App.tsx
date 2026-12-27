/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Film,
  Home,
  Library,
  Moon,
  Search,
  Sun,
  Upload,
  User,
  X,
} from 'lucide-react';
import { audioEngine } from './audio/playerEngine';
import { BOLLYWOOD_2022_MOVIES, BOLLYWOOD_2022_TRACKS } from './data/bollywood2022';
import { ARTISTS, TRACKS } from './data/catalog';
import {
  isTrackUnavailable,
  purgeLegacyPreviewCache,
  verifyTrackPlaybackSource,
} from './services/fullLengthAudio';
import { fetchOpenNetworkTrending } from './services/openMusic';
import { TrackArtwork } from './components/Artwork';
import { HomeView } from './components/HomeView';
import { LibraryTab, LibraryView } from './components/LibraryView';
import { PlayerBar } from './components/PlayerBar';
import { PlaylistModal } from './components/PlaylistModal';
import { ProfileView } from './components/ProfileView';
import { ReelsFeed } from './components/ReelsFeed';
import { SearchView } from './components/SearchView';
import {
  LibraryState,
  NavView,
  Playlist,
  RepeatMode,
  Track,
  UserSession,
} from './types/music';
import {
  loadLibrary,
  loadSession,
  loadTheme,
  saveLibrary,
  saveSession,
  saveTheme,
} from './utils/storage';

const DESKTOP_NAV: Array<{ id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'reels', label: 'Music Reels', icon: Film },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'profile', label: 'Profile', icon: User },
];

// Exact 4-item bottom navigation bar requested: Home, Search, Library, Profile
const MOBILE_BOTTOM_NAV: Array<{ id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'profile', label: 'Profile', icon: User },
];

const MONO_PLAYLIST_GRADIENTS: Array<[string, string]> = [
  ['#171717', '#525252'],
  ['#262626', '#0a0a0a'],
  ['#404040', '#141414'],
  ['#333333', '#000000'],
];

function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-black text-white dark:bg-white dark:text-black">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="2" y="7" width="2" height="4" rx="1" fill="currentColor" />
          <rect x="5.5" y="3.5" width="2" height="9.5" rx="1" fill="currentColor" />
          <rect x="9" y="5.5" width="2" height="6" rx="1" fill="currentColor" />
          <rect x="12.5" y="2.5" width="2" height="11" rx="1" fill="currentColor" />
        </svg>
      </span>
      <span className="font-display text-lg font-bold tracking-tight text-black dark:text-white">
        Bollywood Music
      </span>
    </span>
  );
}

export default function App() {
  const [view, setView] = useState<NavView>('home');
  const [libraryTab, setLibraryTab] = useState<LibraryTab>('favorites');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [session, setSession] = useState<UserSession>(() => loadSession());
  const [library, setLibrary] = useState<LibraryState>(() => loadLibrary(loadSession().userId));

  // Track patches for verified durations, stream status updates, and user-attached audio files
  const [trackPatches, setTrackPatches] = useState<Record<string, Partial<Track>>>({});

  const [extraTracks, setExtraTracks] = useState<Track[]>([]);

  // Combine full-length studio tracks + full-length Open Network / local uploads + Bollywood 2022 catalog
  const allTracks = useMemo(() => {
    const map = new Map<string, Track>();
    for (const t of TRACKS) {
      const patch = trackPatches[t.id];
      map.set(t.id, patch ? { ...t, ...patch } : t);
    }
    for (const t of extraTracks) {
      const patch = trackPatches[t.id];
      map.set(t.id, patch ? { ...t, ...patch } : t);
    }
    for (const t of BOLLYWOOD_2022_TRACKS) {
      const patch = trackPatches[t.id];
      map.set(t.id, patch ? { ...t, ...patch } : t);
    }
    return Array.from(map.values());
  }, [trackPatches, extraTracks]);

  const [queue, setQueue] = useState<Track[]>(() => [...TRACKS, ...BOLLYWOOD_2022_TRACKS]);
  const [currentTrackId, setCurrentTrackId] = useState<string>(TRACKS[0].id);
  const currentTrack = useMemo(
    () => allTracks.find((t) => t.id === currentTrackId) || allTracks[0] || null,
    [allTracks, currentTrackId],
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(TRACKS[0].durationSec);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('all');
  const [autoAdvance, setAutoAdvance] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [playlistModalTrack, setPlaylistModalTrack] = useState<Track | null>(null);
  const [attachTargetTrack, setAttachTargetTrack] = useState<Track | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [reelsOverrideQueue, setReelsOverrideQueue] = useState<Track[] | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const attachFileRef = useRef<HTMLInputElement | null>(null);
  const lastSavedSecRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const playbackRequestIdRef = useRef(0);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveSession(session);
    setLibrary(loadLibrary(session.userId));
  }, [session.userId]);

  useEffect(() => {
    saveLibrary(session.userId, library);
  }, [session.userId, library]);

  // Purge any legacy 30s preview cache and load verified full-length Audius Open Network tracks
  useEffect(() => {
    purgeLegacyPreviewCache();
    let cancelled = false;
    (async () => {
      try {
        const openTracks = await fetchOpenNetworkTrending(10);
        if (cancelled || openTracks.length === 0) return;
        setExtraTracks((prev) => {
          const map = new Map(prev.map((t) => [t.id, t]));
          openTracks.forEach((t) => map.set(t.id, t));
          return Array.from(map.values());
        });
      } catch {
        // Offline or Open Network unreachable — full-length studio tracks & local import remain available
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const recordHistory = useCallback((trackId: string, secDelta = 0) => {
    setLibrary((prev) => {
      const existingIdx = prev.history.findIndex((h) => h.trackId === trackId);
      let nextHistory = [...prev.history];
      if (existingIdx === 0) {
        nextHistory[0] = {
          ...nextHistory[0],
          playedAt: Date.now(),
          secondsListened: nextHistory[0].secondsListened + secDelta,
        };
      } else if (existingIdx > 0) {
        const entry = nextHistory.splice(existingIdx, 1)[0];
        nextHistory.unshift({ ...entry, playedAt: Date.now() });
      } else {
        nextHistory.unshift({ trackId, playedAt: Date.now(), secondsListened: secDelta });
      }
      if (nextHistory.length > 40) nextHistory = nextHistory.slice(0, 40);
      return {
        ...prev,
        history: nextHistory,
        totalListeningSec: prev.totalListeningSec + secDelta,
      };
    });
  }, []);

  const startPlaybackForTrack = useCallback(
    async (track: Track) => {
      const reqId = ++playbackRequestIdRef.current;
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      lastSavedSecRef.current = 0;

      if (isTrackUnavailable(track)) {
        setResolvingId(null);
        setIsPlaying(false);
        setDuration(track.durationSec);
        showToast(
          `Full-length playback is unavailable for “${track.title}”. Attach a licensed audio file to play it.`,
        );
        return;
      }

      if (track.audioType === 'stream') {
        setResolvingId(track.id);
        setIsPlaying(false);
        const check = await verifyTrackPlaybackSource(track);
        const isStale = reqId !== playbackRequestIdRef.current;
        if (!isStale) setResolvingId(null);

        if (!check.ok) {
          setTrackPatches((prev) => {
            if (prev[track.id]?.audioType === 'local') return prev;
            return {
              ...prev,
              [track.id]: {
                ...prev[track.id],
                audioStatus: 'unavailable',
                licenseLabel: 'Full-length stream unavailable',
              },
            };
          });
          if (!isStale) {
            setIsPlaying(false);
            showToast(check.reason || `Full-length stream is unavailable for “${track.title}”.`);
          }
          return;
        }

        if (isStale) return;
        const verifiedDur = check.durationSec && check.durationSec > 0 ? check.durationSec : track.durationSec;
        const updatedTrack = verifiedDur !== track.durationSec ? { ...track, durationSec: verifiedDur } : track;
        if (verifiedDur !== track.durationSec) {
          setTrackPatches((prev) => ({
            ...prev,
            [track.id]: { ...prev[track.id], durationSec: verifiedDur },
          }));
        }
        setDuration(verifiedDur);
        setIsPlaying(true);
        audioEngine.loadAndPlay(updatedTrack, 0);
        recordHistory(updatedTrack.id, 0);
        return;
      }

      setResolvingId(null);
      setDuration(track.durationSec);
      setIsPlaying(true);
      audioEngine.loadAndPlay(track, 0);
      recordHistory(track.id, 0);
    },
    [recordHistory, showToast],
  );

  const playTrack = useCallback(
    (track: Track, customQueue?: Track[]) => {
      if (customQueue && customQueue.length > 0) setQueue(customQueue);
      if (currentTrack?.id === track.id && !isTrackUnavailable(track)) {
        if (isPlaying) {
          audioEngine.pause();
          setIsPlaying(false);
        } else {
          if (audioEngine.hasTrackEnded()) {
            audioEngine.loadAndPlay(track, 0);
            setCurrentTime(0);
          } else if (currentTime === 0) {
            audioEngine.loadAndPlay(track, 0);
          } else {
            audioEngine.resume();
          }
          setIsPlaying(true);
        }
        return;
      }
      void startPlaybackForTrack(track);
    },
    [currentTrack?.id, isPlaying, currentTime, startPlaybackForTrack],
  );

  const selectReelTrack = useCallback(
    (track: Track, autoPlay = true) => {
      if (currentTrack?.id === track.id) {
        if (autoPlay && !isPlaying && !isTrackUnavailable(track)) {
          audioEngine.resume();
          setIsPlaying(true);
        }
        return;
      }
      if (autoPlay) {
        void startPlaybackForTrack(track);
      } else {
        setCurrentTrackId(track.id);
      }
    },
    [currentTrack?.id, isPlaying, startPlaybackForTrack],
  );

  const handleTogglePlay = useCallback(() => {
    if (!currentTrack) return;
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
      return;
    }
    if (isTrackUnavailable(currentTrack)) {
      void startPlaybackForTrack(currentTrack);
      return;
    }
    if (audioEngine.hasTrackEnded()) {
      audioEngine.loadAndPlay(currentTrack, 0);
      setCurrentTime(0);
    } else if (currentTime === 0) {
      audioEngine.loadAndPlay(currentTrack, 0);
    } else {
      audioEngine.resume();
    }
    setIsPlaying(true);
  }, [currentTrack, isPlaying, currentTime, startPlaybackForTrack]);

  const handleNext = useCallback(() => {
    const activeList = view === 'reels' && reelsOverrideQueue ? reelsOverrideQueue : queue;
    if (activeList.length === 0) return;
    let nextIdx = 0;
    if (shuffle && activeList.length > 1) {
      nextIdx = Math.floor(Math.random() * activeList.length);
      if (activeList[nextIdx].id === currentTrack?.id) nextIdx = (nextIdx + 1) % activeList.length;
    } else {
      const idx = activeList.findIndex((t) => t.id === currentTrack?.id);
      nextIdx = (idx + 1) % activeList.length;
    }
    const target = allTracks.find((t) => t.id === activeList[nextIdx].id) || activeList[nextIdx];
    void startPlaybackForTrack(target);
  }, [view, reelsOverrideQueue, queue, shuffle, currentTrack?.id, allTracks, startPlaybackForTrack]);

  const handlePrev = useCallback(() => {
    if (currentTime > 4) {
      audioEngine.seek(0);
      setCurrentTime(0);
      return;
    }
    const activeList = view === 'reels' && reelsOverrideQueue ? reelsOverrideQueue : queue;
    if (activeList.length === 0) return;
    const idx = activeList.findIndex((t) => t.id === currentTrack?.id);
    const prevIdx = (idx - 1 + activeList.length) % activeList.length;
    const target = allTracks.find((t) => t.id === activeList[prevIdx].id) || activeList[prevIdx];
    void startPlaybackForTrack(target);
  }, [currentTime, view, reelsOverrideQueue, queue, currentTrack?.id, allTracks, startPlaybackForTrack]);

  useEffect(() => {
    audioEngine.setCallbacks({
      onTimeUpdate: (time, dur) => {
        setCurrentTime(time);
        if (Number.isFinite(dur) && dur > 0) {
          setDuration(dur);
          // Sync exact original audio duration back onto local/stream tracks so UI always matches file length
          if (
            currentTrack &&
            (currentTrack.audioType === 'local' || currentTrack.audioType === 'stream') &&
            Math.abs(currentTrack.durationSec - dur) > 1
          ) {
            const rounded = Math.round(dur);
            setTrackPatches((prev) => ({
              ...prev,
              [currentTrack.id]: { ...prev[currentTrack.id], durationSec: rounded },
            }));
            setExtraTracks((prev) =>
              prev.map((t) => (t.id === currentTrack.id ? { ...t, durationSec: rounded } : t)),
            );
          }
        }
        if (currentTrack && time - lastSavedSecRef.current >= 10) {
          lastSavedSecRef.current = time;
          recordHistory(currentTrack.id, 10);
        }
      },
      onEnded: () => {
        // Triggered strictly when the audio engine confirms the final second has finished playing
        if (repeat === 'one' && currentTrack) {
          setCurrentTime(0);
          audioEngine.loadAndPlay(currentTrack, 0);
          setIsPlaying(true);
          return;
        }
        if (view === 'reels' && !autoAdvance) {
          setIsPlaying(false);
          return;
        }
        if (repeat === 'all' || autoAdvance) {
          handleNext();
        } else {
          setIsPlaying(false);
        }
      },
      onError: (msg) => {
        setIsPlaying(false);
        showToast(msg);
      },
    });
  }, [repeat, currentTrack, view, autoAdvance, handleNext, recordHistory, showToast]);

  const handleSeek = useCallback((sec: number) => {
    setCurrentTime(sec);
    audioEngine.seek(sec);
  }, []);

  const handleVolumeChange = useCallback((vol: number) => {
    setVolume(vol);
    if (vol > 0 && isMuted) {
      setIsMuted(false);
      audioEngine.setMuted(false);
    }
    audioEngine.setVolume(vol);
  }, [isMuted]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleFavorite = useCallback((trackId: string) => {
    setLibrary((prev) => {
      const exists = prev.favorites.includes(trackId);
      showToast(exists ? 'Removed from Favorites' : 'Saved to Favorites');
      return {
        ...prev,
        favorites: exists ? prev.favorites.filter((id) => id !== trackId) : [trackId, ...prev.favorites],
      };
    });
  }, [showToast]);

  const handleToggleLike = useCallback((trackId: string) => {
    setLibrary((prev) => ({
      ...prev,
      liked: prev.liked.includes(trackId) ? prev.liked.filter((id) => id !== trackId) : [...prev.liked, trackId],
      disliked: prev.disliked.filter((id) => id !== trackId),
    }));
  }, []);

  const handleToggleDislike = useCallback((trackId: string) => {
    setLibrary((prev) => ({
      ...prev,
      disliked: prev.disliked.includes(trackId) ? prev.disliked.filter((id) => id !== trackId) : [...prev.disliked, trackId],
      liked: prev.liked.filter((id) => id !== trackId),
    }));
  }, []);

  const handleCreatePlaylist = useCallback((name: string, description: string, initialTrackId?: string) => {
    const [accentFrom, accentTo] = MONO_PLAYLIST_GRADIENTS[Math.floor(Math.random() * MONO_PLAYLIST_GRADIENTS.length)];
    const pl: Playlist = {
      id: `pl_${Date.now().toString(36)}`,
      name,
      description,
      trackIds: initialTrackId ? [initialTrackId] : [],
      accentFrom,
      accentTo,
      createdAt: Date.now(),
    };
    setLibrary((prev) => ({ ...prev, playlists: [pl, ...prev.playlists] }));
    showToast(`Created playlist “${name}”`);
  }, [showToast]);

  const handleDeletePlaylist = useCallback((playlistId: string) => {
    setLibrary((prev) => ({ ...prev, playlists: prev.playlists.filter((p) => p.id !== playlistId) }));
    showToast('Playlist deleted');
  }, [showToast]);

  const handleToggleTrackInPlaylist = useCallback((playlistId: string, trackId: string) => {
    setLibrary((prev) => ({
      ...prev,
      playlists: prev.playlists.map((p) => {
        if (p.id !== playlistId) return p;
        const has = p.trackIds.includes(trackId);
        showToast(has ? `Removed from ${p.name}` : `Added to ${p.name}`);
        return {
          ...p,
          trackIds: has ? p.trackIds.filter((id) => id !== trackId) : [...p.trackIds, trackId],
        };
      }),
    }));
  }, [showToast]);

  const handleShuffleTracks = useCallback((list: Track[]) => {
    if (list.length === 0) return;
    const shuffled = [...list].sort(() => Math.random() - 0.5);
    setShuffle(true);
    setQueue(shuffled);
    void startPlaybackForTrack(shuffled[0]);
  }, [startPlaybackForTrack]);

  const handleShare = useCallback(async (track: Track) => {
    const text = `Listening to "${track.title}" by ${track.singers || track.artistName}${track.movieName ? ` (${track.movieName})` : ''}.`;
    if (navigator.share) {
      try {
        await navigator.share({ title: track.title, text });
        return;
      } catch {
        // Cancelled
      }
    }
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Song info copied to clipboard');
        return;
      } catch {
        // Ignore
      }
    }
    showToast(`Share: ${track.title}`);
  }, [showToast]);

  const probeAudioDuration = (url: string): Promise<number | null> =>
    new Promise((resolve) => {
      const probe = new Audio();
      probe.preload = 'metadata';
      const cleanup = () => {
        probe.src = '';
      };
      probe.addEventListener('loadedmetadata', () => {
        const dur = Number.isFinite(probe.duration) && probe.duration > 0 ? Math.round(probe.duration) : null;
        cleanup();
        resolve(dur);
      });
      probe.addEventListener('error', () => {
        cleanup();
        resolve(null);
      });
      probe.src = url;
    });

  const handleImportAudioFiles = useCallback(async (files: FileList) => {
    const fileArr = Array.from(files);
    const added: Track[] = await Promise.all(
      fileArr.map(async (file) => {
        const url = URL.createObjectURL(file);
        const exactDur = (await probeAudioDuration(url)) ?? 0;
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        return {
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: cleanTitle,
          artistId: 'local-upload',
          artistName: 'Local Library',
          album: 'Imported Audio',
          year: 2026,
          durationSec: exactDur || 1,
          language: 'Hindi' as const,
          genre: 'Trending' as const,
          plays: 1,
          likes: 0,
          coverPalette: ['#171717', '#404040', '#d4d4d4'] as [string, string, string],
          coverMotif: 'vinyl' as const,
          audioType: 'local' as const,
          audioStatus: 'ready' as const,
          streamUrl: url,
          licenseLabel: 'Full local audio file',
          moodLine: 'Complete original audio file imported from your device',
        };
      }),
    );
    if (added.length > 0) {
      setExtraTracks((prev) => [...added, ...prev]);
      showToast(`Imported ${added.length} full-length audio file${added.length > 1 ? 's' : ''}`);
      void startPlaybackForTrack(added[0]);
    }
  }, [startPlaybackForTrack, showToast]);

  const handleAttachAudio = useCallback((track: Track) => {
    setAttachTargetTrack(track);
    attachFileRef.current?.click();
  }, []);

  const handleAttachFileSelected = useCallback(async (files: FileList) => {
    const file = files[0];
    if (!file || !attachTargetTrack) return;
    const url = URL.createObjectURL(file);
    const exactDur = (await probeAudioDuration(url)) ?? attachTargetTrack.durationSec;
    const updated: Track = {
      ...attachTargetTrack,
      durationSec: exactDur > 0 ? exactDur : attachTargetTrack.durationSec,
      audioType: 'local',
      audioStatus: 'ready',
      streamUrl: url,
      licenseLabel: 'Full local audio file',
    };
    setTrackPatches((prev) => ({
      ...prev,
      [attachTargetTrack.id]: {
        durationSec: updated.durationSec,
        audioType: 'local',
        audioStatus: 'ready',
        streamUrl: url,
        licenseLabel: 'Full local audio file',
      },
    }));
    showToast(`Attached full-length audio to “${attachTargetTrack.title}”`);
    setAttachTargetTrack(null);
    void startPlaybackForTrack(updated);
  }, [attachTargetTrack, startPlaybackForTrack, showToast]);

  const handleArtistClick = useCallback((artistId: string) => {
    const artist = ARTISTS.find((a) => a.id === artistId);
    if (!artist) return;
    setSearchQuery(artist.name.split(' ')[0]);
    setView('search');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAddExternalTracks = useCallback((newTracks: Track[]) => {
    setExtraTracks((prev) => {
      const map = new Map(prev.map((t) => [t.id, t]));
      newTracks.forEach((t) => map.set(t.id, t));
      return Array.from(map.values());
    });
  }, []);

  const quickResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { tracks: [], movies: [] };
    return {
      movies: BOLLYWOOD_2022_MOVIES.filter((m) => m.title.toLowerCase().includes(q)).slice(0, 3),
      tracks: allTracks
        .filter((t) =>
          `${t.title} ${t.singers || ''} ${t.artistName} ${t.movieName || ''}`.toLowerCase().includes(q),
        )
        .slice(0, 5),
    };
  }, [searchQuery, allTracks]);

  const handleNavigate = (next: NavView) => {
    setView(next);
    if (next !== 'reels') setReelsOverrideQueue(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isReels = view === 'reels';
  const reelsTracks = reelsOverrideQueue || allTracks;

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#0a0a0a] dark:bg-[#050505] dark:text-[#fafafa]">
      {/* Hidden audio upload inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleImportAudioFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />
      <input
        ref={attachFileRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleAttachFileSelected(e.target.files);
            e.target.value = '';
          }
        }}
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed top-0 left-0 bottom-0 z-30 w-60 flex-col border-r border-black/10 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-[#080808]/95">
        <div className="flex h-16 items-center px-5">
          <button type="button" onClick={() => handleNavigate('home')}>
            <BrandMark />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {DESKTOP_NAV.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNavigate(id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-neutral-600 hover:bg-black/5 hover:text-black dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}

          <div className="my-4 border-t border-black/10 dark:border-white/10" />

          <div className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Playlists
          </div>
          {library.playlists.slice(0, 5).map((pl) => (
            <button
              key={pl.id}
              type="button"
              onClick={() => {
                setLibraryTab('playlists');
                handleNavigate('library');
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2 text-left text-xs font-medium text-neutral-600 hover:bg-black/5 hover:text-black dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ background: `linear-gradient(135deg, ${pl.accentFrom}, ${pl.accentTo})` }}
              />
              <span className="truncate">{pl.name}</span>
            </button>
          ))}
        </nav>

        <div className={`border-t border-black/10 p-3 space-y-1 dark:border-white/10 ${isReels ? 'mb-0' : 'mb-[82px]'}`}>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2 text-xs font-medium text-neutral-600 hover:bg-black/5 hover:text-black dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
          >
            <Upload className="h-4 w-4" />
            <span>Import Audio</span>
          </button>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2 text-xs font-medium text-neutral-600 hover:bg-black/5 hover:text-black dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`lg:pl-60 flex flex-col min-h-screen ${isReels ? 'pb-0' : 'pb-[148px] lg:pb-[98px]'}`}>
        <header
          className={`sticky top-0 z-30 h-16 items-center justify-between gap-3 border-b border-black/10 bg-white/95 px-4 backdrop-blur-xl sm:px-6 dark:border-white/10 dark:bg-[#050505]/95 ${
            isReels ? 'flex lg:hidden' : 'flex'
          }`}
        >
          <button type="button" onClick={() => handleNavigate('home')} className="lg:hidden shrink-0">
            <BrandMark />
          </button>

          <div className="relative flex-1 max-w-md hidden sm:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Search movies or songs..."
              className="w-full rounded-full border border-black/12 bg-neutral-100 py-2 pl-10 pr-8 text-sm text-black placeholder:text-neutral-500 focus:border-black dark:border-white/12 dark:bg-[#141414] dark:text-white dark:focus:border-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-black dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {searchFocused && searchQuery.trim() && (
              <div className="absolute left-0 right-0 top-12 z-50 rounded-xl border border-black/12 bg-white p-2 shadow-2xl dark:border-white/12 dark:bg-[#121212]">
                {quickResults.movies.length === 0 && quickResults.tracks.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-neutral-500">
                    No instant matches for “{searchQuery}”.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {quickResults.movies.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onMouseDown={() => {
                          setSearchQuery(m.title);
                          setView('search');
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <span className="font-semibold text-black dark:text-white">{m.title}</span>
                        <span className="text-[11px] text-neutral-500">Movie · 2022</span>
                      </button>
                    ))}
                    {quickResults.tracks.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onMouseDown={() => playTrack(t, quickResults.tracks)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        <div className="h-8 w-8 shrink-0 overflow-hidden rounded-md">
                          <TrackArtwork track={t} className="h-full w-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold text-black dark:text-white">{t.title}</div>
                          <div className="truncate text-[11px] text-neutral-500">
                            {t.singers || t.artistName}
                            {t.movieName ? ` · ${t.movieName}` : ''}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('reels')}
              className="flex lg:hidden h-9 items-center gap-1.5 rounded-full border border-black/15 px-3 text-xs font-medium text-black dark:border-white/20 dark:text-white"
            >
              <Film className="h-3.5 w-3.5" />
              <span>Reels</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label="Toggle theme"
              className="flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-black/15 text-black dark:border-white/20 dark:text-white"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              className="hidden sm:flex h-9 items-center gap-2 rounded-full bg-black pl-1 pr-3.5 text-xs font-semibold text-white dark:bg-white dark:text-black"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 dark:bg-black/10 font-display text-[11px] font-bold">
                {session.name.slice(0, 2).toUpperCase()}
              </span>
              <span>{session.isGuest ? 'Profile' : session.name.split(' ')[0]}</span>
            </button>
          </div>
        </header>

        <main className={isReels ? 'flex-1' : 'mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 sm:px-6 lg:px-8'}>
          {view === 'home' && (
            <HomeView
              movies={BOLLYWOOD_2022_MOVIES}
              tracks={allTracks}
              artists={ARTISTS}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              favorites={library.favorites}
              history={library.history}
              onPlayTrack={playTrack}
              onShuffleTracks={handleShuffleTracks}
              onToggleFavorite={handleToggleFavorite}
              onAddToPlaylist={setPlaylistModalTrack}
              onArtistClick={handleArtistClick}
              onAttachAudio={handleAttachAudio}
              onOpenReels={(q) => {
                if (q && q.length > 0) setReelsOverrideQueue(q);
                setView('reels');
              }}
              onOpenSearch={(preset) => {
                if (preset) setSearchQuery(preset);
                handleNavigate('search');
              }}
              onOpenLibrary={(t) => {
                setLibraryTab(t);
                handleNavigate('library');
              }}
            />
          )}

          {view === 'search' && (
            <SearchView
              movies={BOLLYWOOD_2022_MOVIES}
              tracks={allTracks}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              favorites={library.favorites}
              onPlayTrack={playTrack}
              onToggleFavorite={handleToggleFavorite}
              onAddToPlaylist={setPlaylistModalTrack}
              onArtistClick={handleArtistClick}
              onAttachAudio={handleAttachAudio}
              onAddExternalTracks={handleAddExternalTracks}
            />
          )}

          {view === 'reels' && (
            <ReelsFeed
              tracks={reelsTracks}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              isResolving={Boolean(currentTrack && resolvingId === currentTrack.id)}
              currentTime={currentTime}
              duration={duration}
              isMuted={isMuted}
              favorites={library.favorites}
              liked={library.liked}
              disliked={library.disliked}
              autoAdvance={autoAdvance}
              onSelectTrack={selectReelTrack}
              onTogglePlay={handleTogglePlay}
              onSeek={handleSeek}
              onToggleMute={handleToggleMute}
              onToggleFavorite={handleToggleFavorite}
              onToggleLike={handleToggleLike}
              onToggleDislike={handleToggleDislike}
              onAddToPlaylist={setPlaylistModalTrack}
              onShare={handleShare}
              onArtistClick={handleArtistClick}
              onToggleAutoAdvance={() => setAutoAdvance((v) => !v)}
            />
          )}

          {view === 'library' && (
            <LibraryView
              initialTab={libraryTab}
              movies={BOLLYWOOD_2022_MOVIES}
              tracks={allTracks}
              favorites={library.favorites}
              history={library.history}
              playlists={library.playlists}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onPlayTrack={playTrack}
              onShuffleTracks={handleShuffleTracks}
              onOpenReels={(list) => {
                if (!list || list.length === 0) return;
                setReelsOverrideQueue(list);
                setView('reels');
                void startPlaybackForTrack(list[0]);
              }}
              onToggleFavorite={handleToggleFavorite}
              onAddToPlaylist={setPlaylistModalTrack}
              onCreatePlaylist={(n, d) => handleCreatePlaylist(n, d)}
              onDeletePlaylist={handleDeletePlaylist}
              onRemoveTrackFromPlaylist={handleToggleTrackInPlaylist}
              onClearHistory={() => {
                setLibrary((prev) => ({ ...prev, history: [] }));
                showToast('Recently played cleared');
              }}
              onArtistClick={handleArtistClick}
              onAttachAudio={handleAttachAudio}
            />
          )}

          {view === 'profile' && (
            <ProfileView
              session={session}
              library={library}
              tracks={allTracks}
              theme={theme}
              currentTrack={currentTrack}
              isPlaying={isPlaying}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              onSessionChange={setSession}
              onClearHistory={() => {
                setLibrary((prev) => ({ ...prev, history: [] }));
                showToast('Listening history cleared');
              }}
              onImportAudioFiles={handleImportAudioFiles}
              onPlayTrack={playTrack}
              onShuffleTracks={handleShuffleTracks}
              onToggleFavorite={handleToggleFavorite}
              onAddToPlaylist={setPlaylistModalTrack}
              onCreatePlaylist={(n, d) => handleCreatePlaylist(n, d)}
              onDeletePlaylist={handleDeletePlaylist}
              onRemoveTrackFromPlaylist={handleToggleTrackInPlaylist}
              onArtistClick={handleArtistClick}
              onAttachAudio={handleAttachAudio}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      {/* Persistent Player Bar */}
      {!isReels && (
        <PlayerBar
          track={currentTrack}
          isPlaying={isPlaying}
          isResolving={Boolean(currentTrack && resolvingId === currentTrack.id)}
          currentTime={currentTime}
          duration={duration}
          volume={volume}
          isMuted={isMuted}
          shuffle={shuffle}
          repeat={repeat}
          isFavorite={currentTrack ? library.favorites.includes(currentTrack.id) : false}
          onTogglePlay={handleTogglePlay}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={handleSeek}
          onVolumeChange={handleVolumeChange}
          onToggleMute={handleToggleMute}
          onToggleShuffle={() => setShuffle((s) => !s)}
          onCycleRepeat={() => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'))}
          onToggleFavorite={handleToggleFavorite}
          onOpenReels={() => handleNavigate('reels')}
          onArtistClick={handleArtistClick}
        />
      )}

      {/* Exact Requested Mobile Bottom Nav Bar: Home | Search | Library | Profile */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 items-center border-t border-black/10 bg-white/95 backdrop-blur-xl pb-safe dark:border-white/10 dark:bg-[#060606]/95"
      >
        {MOBILE_BOTTOM_NAV.map(({ id, label, icon: Icon }) => {
          const active = view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleNavigate(id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 transition-colors ${
                active ? 'text-black dark:text-white' : 'text-neutral-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px] font-medium">{label}</span>
            </button>
          );
        })}
      </nav>

      <PlaylistModal
        track={playlistModalTrack}
        playlists={library.playlists}
        onClose={() => setPlaylistModalTrack(null)}
        onToggleTrackInPlaylist={handleToggleTrackInPlaylist}
        onCreatePlaylist={handleCreatePlaylist}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] rounded-full bg-black px-5 py-2.5 text-center text-xs font-medium text-white shadow-2xl ring-1 ring-white/20 dark:bg-white dark:text-black"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
